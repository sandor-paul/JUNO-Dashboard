
import { createClient } from '@supabase/supabase-js';
import axios from 'axios';
import * as dotenv from 'dotenv';

dotenv.config();

// --- CONFIGURATION ---
const CLICKUP_API_KEY = process.env.CLICKUP_API_KEY || 'pk_294848826_GARZNOONREPJLGWQYMKX4ACDEKHPKXK5';
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://cqrlwgxdsldkzjlfzwpg.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNxcmx3Z3hkc2xka3pqbGZ6d3BnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM2MzY5NjksImV4cCI6MjA3OTIxMjk2OX0.9cYed7ZlPqmsytIuUVT8cxtbZ73b-YbenK_4hKgXzMo';

// --- IDS (Cleaned from your inputs) ---
const PROJECTS_SPACE_ID = '90165501649';
const EMPLOYEES_LIST_ID = '901611892630';
const CONTRACTORS_LIST_ID = '901611892611';

// --- SETUP ---
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
const clickup = axios.create({
  baseURL: 'https://api.clickup.com/api/v2',
  headers: { Authorization: CLICKUP_API_KEY }
});

console.log("--- JUNO SYNC STARTED ---");

async function syncListToPeople(listId: string, type: 'EMPLOYEE' | 'CONTRACTOR') {
  if (!listId) return;
  console.log(`  > Syncing list ${listId} as ${type}...`);
  
  try {
    const response = await clickup.get(`/list/${listId}/task?include_closed=true`);
    const tasks = response.data.tasks;

    for (const task of tasks) {
      const rateField = task.custom_fields.find((f: any) => f.name.includes('Rate'));
      const roleField = task.custom_fields.find((f: any) => f.name === 'Role');
      const emailField = task.custom_fields.find((f: any) => f.name === 'Email');

      const employeeData = {
        clickup_user_id: task.assignees[0]?.id?.toString() || null,
        crm_item_id: task.id,
        full_name: task.name,
        role: roleField?.type_config?.options?.[roleField.value]?.name || roleField?.value || (type === 'CONTRACTOR' ? 'External Partner' : 'Team Member'),
        type: type, 
        default_hourly_rate: rateField?.value ? parseFloat(rateField.value) : 0,
        email: emailField?.value,
      };

      await supabase
        .from('people')
        .upsert(employeeData, { onConflict: 'crm_item_id' });
    }
  } catch (e) {
    console.error(`    Failed to sync list ${listId}`, e.message);
  }
}

async function syncProjectsAndTasks() {
  if (!PROJECTS_SPACE_ID) return;
  console.log("Step 2: Syncing Projects, Tasks & Expenses...");

  try {
    const foldersReq = await clickup.get(`/space/${PROJECTS_SPACE_ID}/folder`);
    const folders = foldersReq.data.folders;

    for (const folder of folders) {
      console.log(`Processing Client Folder: ${folder.name}`);

      // 1. Sync Company
      const { data: companyData } = await supabase
        .from('companies')
        .upsert({ 
          clickup_id: folder.id, 
          name: folder.name 
        }, { onConflict: 'clickup_id' })
        .select()
        .single();

      if (!companyData) continue;

      const projectLists = folder.lists.filter((l: any) => !l.name.includes('Expense') && !l.name.includes('Document') && !l.name.includes('Account'));
      const expenseLists = folder.lists.filter((l: any) => l.name.includes('Expense'));

      const syncedProjects = new Map<string, any>(); 

      // 2. Sync Projects
      for (const list of projectLists) {
        const tasksReq = await clickup.get(`/list/${list.id}/task?include_closed=true`);
        const allTasks = tasksReq.data.tasks;
        
        const parentTask = allTasks.find((t: any) => 
          t.custom_fields.some((f: any) => f.name.toLowerCase().includes('budget') && f.value)
        ) || allTasks[0];

        if (!parentTask) continue;

        const budgetField = parentTask.custom_fields.find((f: any) => f.name.toLowerCase().includes('budget'));
        const budget = budgetField?.value ? parseFloat(budgetField.value) : 0;

        const { data: projectData } = await supabase
          .from('projects')
          .upsert({
            clickup_list_id: list.id,
            clickup_parent_task_id: parentTask.id,
            name: list.name,
            company_id: companyData.id,
            status: parentTask.status.status.charAt(0).toUpperCase() + parentTask.status.status.slice(1), 
            due_date: parentTask.due_date ? new Date(parseInt(parentTask.due_date)).toISOString() : null,
            project_budget: budget
          }, { onConflict: 'clickup_list_id' })
          .select()
          .single();

        if (projectData) {
            syncedProjects.set(list.id, projectData.id);
            syncedProjects.set(parentTask.id, projectData.id); 

            // Sync Tasks
            for (const task of allTasks) {
                if (task.id === parentTask.id) continue;
                const timeTracked = task.time_spent ? parseInt(task.time_spent) / 3600000 : 0;
                let hourlyRate = 0;
                let assigneeId = null;
                if (task.assignees.length > 0) {
                    const assignee = task.assignees[0];
                    const { data: person } = await supabase
                      .from('people')
                      .select('id, default_hourly_rate')
                      .eq('email', assignee.email) 
                      .single();
                    if (person) {
                        assigneeId = person.id;
                        hourlyRate = Number(person.default_hourly_rate);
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

      // 3. Sync Expenses (UPDATED ROBUST LOGIC)
      for (const list of expenseLists) {
          const expReq = await clickup.get(`/list/${list.id}/task?include_closed=true`);
          const tasks = expReq.data.tasks;
          
          for (const task of tasks) {
              const fields = task.custom_fields;
              
              // Strategy: Find any field that looks like "Amount Spent", "Amount", or is Currency type
              let amountField = fields.find((f: any) => f.name.toLowerCase() === 'amount spent');
              if (!amountField) amountField = fields.find((f: any) => f.name.toLowerCase() === 'amount');
              if (!amountField) amountField = fields.find((f: any) => f.type === 'currency');
              
              const amountValue = amountField?.value ? parseFloat(amountField.value) : 0;
              
              const categoryField = task.custom_fields.find((f: any) => f.name.toLowerCase().includes('category') || f.name.toLowerCase().includes('type'));
              
              let projectId = null;
              if (task.linked_tasks && task.linked_tasks.length > 0) {
                  const linkedId = task.linked_tasks[0].link_id;
                  if (syncedProjects.has(linkedId)) {
                      projectId = syncedProjects.get(linkedId);
                  }
              }
              if (!projectId && syncedProjects.size === 1) {
                  projectId = syncedProjects.values().next().value;
              }

              await supabase.from('expenses').upsert({
                  clickup_item_id: task.id,
                  project_id: projectId, 
                  amount: amountValue,
                  category: categoryField?.type_config?.options?.[categoryField.value]?.name || categoryField?.value || 'General',
                  description: task.name,
                  status: task.status.status,
                  expense_date: task.due_date ? new Date(parseInt(task.due_date)).toISOString() : new Date().toISOString()
              }, { onConflict: 'clickup_item_id' });
          }
      }
    }
  } catch (e) {
    console.error("Error in projects sync", e);
  }
}

async function main() {
    await syncListToPeople(EMPLOYEES_LIST_ID, 'EMPLOYEE');
    await syncListToPeople(CONTRACTORS_LIST_ID, 'CONTRACTOR');
    await syncProjectsAndTasks();
    console.log("\n--- SYNC COMPLETE ---");
}

main();
