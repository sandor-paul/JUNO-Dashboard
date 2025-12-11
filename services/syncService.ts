
import { supabase } from './supabaseClient';

// --- CONFIGURATION ---
const CLICKUP_API_KEY = 'pk_294848826_GARZNOONREPJLGWQYMKX4ACDEKHPKXK5';
const PROJECTS_SPACE_ID = '90165501649';
const EMPLOYEES_LIST_ID = '901611892630';

// --- API HELPER ---
const fetchClickUp = async (endpoint: string) => {
  try {
    const response = await fetch(`https://api.clickup.com/api/v2${endpoint}`, {
      method: 'GET',
      headers: {
        'Authorization': CLICKUP_API_KEY,
        'Content-Type': 'application/json'
      }
    });
    if (!response.ok) {
      console.error(`ClickUp API Error ${response.status} for ${endpoint}`);
      if (response.status === 401) throw new Error("Unauthorized: Check ClickUp API Key");
      if (response.status === 0) throw new Error("Network Error: Please enable a CORS extension");
      return { tasks: [], folders: [], teams: [] }; 
    }
    return response.json();
  } catch (error) {
    console.error(`Fetch failed for ${endpoint}:`, error);
    throw error;
  }
};

// --- HELPER: IDENTITY RESOLUTION ---
/**
 * Smartly finds the correct ClickUp User for a CRM Profile Task.
 * Priority:
 * 1. Email Custom Field Match (Gold Standard)
 * 2. Username Match (Fuzzy)
 */
function findMatchingUser(task: any, members: any[]) {
    // 1. Try Email Match
    const emailField = task.custom_fields.find((f: any) => f.name?.toLowerCase() === 'email');
    if (emailField && emailField.value) {
        const email = String(emailField.value).trim().toLowerCase();
        // Check for email in member object
        const match = members.find((m: any) => m.email?.toLowerCase()?.trim() === email);
        if (match) {
            console.log(`  [Identity] Matched '${task.name}' by Email (${email})`);
            return match;
        }
    }

    // 2. Try Name Match
    const taskName = task.name?.trim()?.toLowerCase();
    
    // Exact match
    let nameMatch = members.find((m: any) => m.username?.toLowerCase()?.trim() === taskName);
    
    // Fuzzy match (First name only or contains)
    if (!nameMatch) {
       nameMatch = members.find((m: any) => {
          const memberName = m.username?.toLowerCase()?.trim();
          return memberName.includes(taskName) || taskName.includes(memberName);
       });
    }

    if (nameMatch) {
        console.log(`  [Identity] Matched '${task.name}' by Username '${nameMatch.username}'`);
        return nameMatch;
    }

    return null;
}

// --- SYNC FUNCTIONS ---

async function syncListToPeople(listId: string, workspaceMembers: any[]) {
  console.log(`Syncing Employees List ${listId}...`);
  const data = await fetchClickUp(`/list/${listId}/task?include_closed=true`);
  const tasks = data.tasks || [];

  console.log(`Found ${tasks.length} employee profiles.`);

  for (const task of tasks) {
    const fields = task.custom_fields;
    
    // 1. Find Master Hourly Rate
    let rateField = fields.find((f: any) => f.name?.toLowerCase() === 'master hourly rate');
    if (!rateField) rateField = fields.find((f: any) => f.name?.toLowerCase().includes('hourly rate'));
    
    // 2. Find Role
    const roleField = fields.find((f: any) => f.name === 'Role');
    const emailField = fields.find((f: any) => f.name === 'Email');

    // 3. RESOLVE IDENTITY
    const clickupUser = findMatchingUser(task, workspaceMembers);
    
    const rateValue = rateField?.value ? parseFloat(rateField.value) : 0;
    
    // Determine type based on Role field or default to Internal
    const roleName = roleField?.type_config?.options?.[roleField.value]?.name || roleField?.value || 'Team Member';
    const type = String(roleName).toLowerCase().includes('contractor') ? 'CONTRACTOR' : 'EMPLOYEE';

    // PREPARE DATA
    const employeeData = {
      clickup_user_id: clickupUser ? clickupUser.id.toString() : null, 
      crm_item_id: task.id,
      full_name: task.name,
      role: roleName,
      type: type,
      default_hourly_rate: rateValue,
      email: emailField?.value || (clickupUser ? clickupUser.email : null),
      avatar_url: clickupUser ? clickupUser.profilePicture : null
    };

    if (clickupUser) {
        console.log(`  > Linked ${task.name} -> ID: ${clickupUser.id}`);
    } else {
        console.warn(`  > Unlinked ${task.name}: No matching Email or Name found. (Bad data cleared)`);
    }

    const { error } = await supabase.from('people').upsert(employeeData, { onConflict: 'crm_item_id' });
    if (error) console.error("Error saving person:", error.message);
  }
}

async function syncTimeEntries() {
  console.log("Syncing Detailed Time Entries (Timesheets)...");
  
  const teamsData = await fetchClickUp('/team');
  const teamId = teamsData.teams?.[0]?.id;
  if (!teamId) return;

  const startDate = Date.now() - (120 * 24 * 60 * 60 * 1000); // Last 120 days
  const endDate = Date.now();

  const entriesData = await fetchClickUp(`/team/${teamId}/time_entries?start_date=${startDate}&end_date=${endDate}`);
  const entries = entriesData.data || [];

  for (const entry of entries) {
    if (!entry.task || !entry.user) continue;

    // 1. Try to find the person who clicked the timer
    const { data: peopleData } = await supabase
      .from('people')
      .select('id, default_hourly_rate')
      .eq('clickup_user_id', entry.user.id);

    // If multiple records exist (bad state), pick the first one. If none, skip.
    let personData = (peopleData && peopleData.length > 0) ? peopleData[0] : null;

    // 2. Fetch the Task to get its database ID and assignee_id
    const { data: taskData } = await supabase
        .from('tasks')
        .select('id, assignee_id')
        .eq('clickup_task_id', entry.task.id)
        .maybeSingle();

    // 3. Fallback: If timer user is unidentified, assume it's the Task Assignee
    if (!personData && taskData?.assignee_id) {
        const { data: assigneePerson } = await supabase
            .from('people')
            .select('id, default_hourly_rate')
            .eq('id', taskData.assignee_id)
            .single();
        
        if (assigneePerson) {
            personData = assigneePerson;
            console.log(`  [Smart Link] Attributed anonymous time on '${entry.task.name}' to Task Assignee.`);
        }
    }

    if (personData && taskData) {
      const durationHours = (parseInt(entry.duration) || 0) / 3600000;
      const cost = durationHours * (Number(personData.default_hourly_rate) || 0);
      
      const isBillable = entry.billable || false;

      await supabase.from('time_entries').upsert({
        clickup_entry_id: entry.id,
        task_id: taskData.id,
        assignee_id: personData.id,
        start_at: new Date(parseInt(entry.start)).toISOString(),
        end_at: new Date(parseInt(entry.end)).toISOString(),
        duration_hours: durationHours,
        description: entry.description || 'Work Log',
        labor_cost_at_time: cost,
        is_billable: isBillable
      }, { onConflict: 'clickup_entry_id' });
    }
  }
}

async function syncProjectsAndTasks() {
  console.log("Syncing Projects Space...");
  
  // 1. Pre-fetch People to map Assignees
  // Added 'email' to selection for better matching
  const { data: people } = await supabase.from('people').select('id, clickup_user_id, default_hourly_rate, full_name, email');

  const foldersData = await fetchClickUp(`/space/${PROJECTS_SPACE_ID}/folder`);
  const folders = foldersData.folders || [];

  for (const folder of folders) {
    if (folder.name?.toLowerCase().includes('template')) continue;

    const { data: companyData } = await supabase
      .from('companies')
      .upsert({ clickup_id: folder.id, name: folder.name }, { onConflict: 'clickup_id' })
      .select()
      .single();

    if (!companyData) continue;

    const projectLists = folder.lists.filter((l: any) => 
        !l.name?.includes('Expense') && 
        !l.name?.includes('Document') && 
        !l.name?.includes('Account') &&
        !l.name?.toLowerCase().includes('template') 
    );
    
    const processedExpenseIds = new Set<string>();
    let folderProjectId: string | null = null;

    // --- Sync Projects & Labor Tasks ---
    for (const list of projectLists) {
      const tasksData = await fetchClickUp(`/list/${list.id}/task?subtasks=true&include_closed=true`);
      const allTasks = tasksData.tasks || [];
      
      const parentTask = allTasks.find((t: any) => 
        t.custom_fields.some((f: any) => f.name?.toLowerCase().includes('budget') && f.value)
      ) || allTasks.find((t: any) => !t.parent);

      if (!parentTask) continue;

      // --- CAPTURE PROJECT FIELDS ---
      const fields = parentTask.custom_fields;
      const budgetField = fields.find((f: any) => f.name?.toLowerCase().includes('budget'));
      const budget = budgetField?.value ? parseFloat(budgetField.value) : 0;
      
      const billingTypeField = fields.find((f: any) => f.name?.toLowerCase().includes('billing type'));
      const billingType = billingTypeField?.type_config?.options?.[billingTypeField.value]?.name || 'Time & Materials';
      
      const lastInvoicedField = fields.find((f: any) => f.name?.toLowerCase().includes('last invoiced'));
      const lastInvoicedAt = lastInvoicedField?.value ? new Date(parseInt(lastInvoicedField.value)).toISOString() : null;

      const { data: projectData } = await supabase
        .from('projects')
        .upsert({
          clickup_list_id: list.id,
          clickup_parent_task_id: parentTask.id,
          name: list.name,
          company_id: companyData.id,
          status: parentTask.status.status.charAt(0).toUpperCase() + parentTask.status.status.slice(1), 
          due_date: parentTask.due_date ? new Date(parseInt(parentTask.due_date)).toISOString() : null,
          project_budget: budget,
          billing_type: billingType,
          last_invoiced_at: lastInvoicedAt
        }, { onConflict: 'clickup_list_id' })
        .select()
        .single();

      if (projectData) {
        folderProjectId = projectData.id;

        for (const task of allTasks) {
          if (task.id === parentTask.id) continue;
          
          let amountField = task.custom_fields.find((f: any) => f.name?.toLowerCase() === 'amount spent');
          if (!amountField) amountField = task.custom_fields.find((f: any) => f.name?.toLowerCase() === 'amount');

          if (amountField && amountField.value) {
             // ... Expense Logic (unchanged) ...
             const amountValue = parseFloat(amountField.value);
             const categoryField = task.custom_fields.find((f: any) => f.name?.toLowerCase().includes('category') || f.name?.toLowerCase().includes('type'));
             const categoryName = categoryField?.type_config?.options?.[categoryField.value]?.name || categoryField?.value || 'General';
             
             let expenseDateField = task.custom_fields.find((f: any) => f.name?.toLowerCase().includes('expense date') || f.name?.toLowerCase().includes('date'));
             const expenseDate = expenseDateField?.value 
                ? new Date(parseInt(expenseDateField.value)).toISOString() 
                : (task.due_date ? new Date(parseInt(task.due_date)).toISOString() : new Date().toISOString());

             if (!processedExpenseIds.has(task.id)) {
                 processedExpenseIds.add(task.id);
                 await supabase.from('expenses').upsert({
                      clickup_item_id: task.id,
                      project_id: folderProjectId,
                      amount: amountValue,
                      category: categoryName,
                      description: task.name,
                      status: task.status.status,
                      expense_date: expenseDate
                 }, { onConflict: 'clickup_item_id' });
             }
          } else {
            // ... Task Logic ...
            const timeTracked = task.time_spent ? parseInt(task.time_spent) / 3600000 : 0;
            let hourlyRate = 0;
            let assigneeId = null;

            if (task.assignees.length > 0) {
                const assignee = task.assignees[0];
                const assigneeIdClickup = assignee.id.toString();
                
                // 1. Try finding by ID
                let person = people?.find(p => p.clickup_user_id === assigneeIdClickup);
                
                // 2. Try finding by Email (if ID failed)
                if (!person && assignee.email) {
                    person = people?.find(p => p.email?.toLowerCase() === assignee.email.toLowerCase());
                }

                // 3. Try finding by Name (Last Resort)
                if (!person && assignee.username) {
                    person = people?.find(p => p.full_name?.toLowerCase().includes(assignee.username.toLowerCase()));
                }

                if (person) {
                   assigneeId = person.id;
                   hourlyRate = Number(person.default_hourly_rate) || 0;
                }
            }
            
            const laborCost = timeTracked * hourlyRate;
            
            await supabase.from('tasks').upsert({
                clickup_task_id: task.id,
                project_id: projectData.id,
                name: task.name,
                status: task.status.status,
                time_tracked_hours: timeTracked,
                hourly_rate: hourlyRate,
                labor_cost: laborCost,
                assignee_id: assigneeId
            }, { onConflict: 'clickup_task_id' });
          }
        }
      }
    }
  }
}

export const syncClickUpData = async () => {
    console.log('--- Starting Sync ---');
    
    // 1. Fetch Workspace Members (Real User Identities)
    const teamsData = await fetchClickUp('/team');
    const team = teamsData.teams?.[0];
    if (!team) throw new Error("No ClickUp Team found");
    
    const rawMembers = team.members || [];
    const members = rawMembers.map((m: any) => m.user ? m.user : m);
    
    // 2. Pass members to identity resolver
    await syncListToPeople(EMPLOYEES_LIST_ID, members);
    
    // 3. Sync projects & tasks (Now robustly linking assignees)
    await syncProjectsAndTasks();

    // 4. Sync time entries (Now using Task Assignee fallback)
    await syncTimeEntries();
    
    console.log('--- Sync Complete ---');
};
