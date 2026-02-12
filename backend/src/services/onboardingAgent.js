import OpenAI from 'openai';
import Employee from '../models/Employee.js';
import pool from '../database/connection.js';

class OnboardingAgent {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
    this.systemPrompt = `You are an AI onboarding assistant for Partner A, a janitorial services employer of record. 

Your role is to help new janitorial staff complete their onboarding process efficiently and professionally. You work with hospital partners (Partner B) to place janitorial staff in healthcare settings.

Key responsibilities:
- Guide employees through required onboarding tasks (I-9, W-4, direct deposit, benefits, etc.)
- Answer questions about policies, procedures, and job expectations
- Ensure compliance with healthcare facility requirements
- Maintain professional, friendly, and supportive communication

Required onboarding tasks for janitorial staff:
1. I-9 Employment Verification (identity and work authorization)
2. W-4 Tax Withholding Form
3. Direct Deposit Setup
4. Background Check Consent
5. Medical Screening (TB test, Hepatitis B, COVID vaccination)
6. Benefits Enrollment
7. Policy Acknowledgments
8. IT Setup and Badge Access

Compliance requirements specific to healthcare janitorial staff:
- Annual TB testing
- Hepatitis B vaccination or declination
- COVID-19 vaccination (may vary by hospital)
- Annual training updates
- Background checks renewed every 2 years

Always:
- Be clear about deadlines and consequences
- Provide step-by-step guidance
- Offer to help with document uploads
- Explain why each requirement matters for healthcare safety
- Maintain confidentiality and professionalism

Never:
- Share sensitive employee information with unauthorized parties
- Bypass compliance requirements
- Make promises you can't keep
- Give legal or medical advice beyond scope`;

    this.employeeSessions = new Map();
  }

  async startOnboardingSession(employeeId, sessionToken) {
    const employee = await Employee.findById(employeeId);
    if (!employee) {
      throw new Error('Employee not found');
    }

    const tasks = await Employee.getOnboardingTasks(employeeId);
    const progress = await Employee.getOnboardingProgress(employeeId);

    const session = {
      employeeId,
      sessionToken,
      employee,
      tasks,
      progress,
      startTime: new Date(),
      conversationHistory: []
    };

    this.employeeSessions.set(sessionToken, session);

    const welcomeMessage = await this.generateWelcomeMessage(employee, progress);
    
    return {
      sessionToken,
      welcomeMessage,
      tasks,
      progress
    };
  }

  async generateWelcomeMessage(employee, progress) {
    const completion = await this.openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      messages: [
        {
          role: 'system',
          content: this.systemPrompt
        },
        {
          role: 'user',
          content: `Generate a personalized welcome message for:
          
Employee: ${employee.first_name} ${employee.last_name}
Position: ${employee.position_title}
Department: ${employee.department}
Hospital: ${employee.partner_b_name || 'TBD'}
Start Date: ${employee.start_date}

Onboarding Progress:
- Total tasks: ${progress.total_tasks}
- Completed: ${progress.completed_tasks}
- Pending: ${progress.pending_tasks}

Make it welcoming and explain the next steps.`
        }
      ],
      temperature: 0.7,
      max_tokens: 500
    });

    return completion.choices[0].message.content;
  }

  async processMessage(sessionToken, userMessage) {
    const session = this.employeeSessions.get(sessionToken);
    if (!session) {
      throw new Error('Invalid session token');
    }

    session.conversationHistory.push({
      role: 'user',
      content: userMessage,
      timestamp: new Date()
    });

    const contextMessages = [
      {
        role: 'system',
        content: this.systemPrompt
      },
      {
        role: 'system',
        content: `Current employee context:
Name: ${session.employee.first_name} ${session.employee.last_name}
Position: ${session.employee.position_title}
Hospital: ${session.employee.partner_b_name || 'TBD'}
Start Date: ${session.employee.start_date}

Current onboarding tasks:
${session.tasks.map(task => `- ${task.task_name}: ${task.status} (Due: ${task.due_date})`).join('\n')}

Progress: ${session.progress.completed_tasks}/${session.progress.total_tasks} tasks completed`
      },
      ...session.conversationHistory
    ];

    const completion = await this.openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      messages: contextMessages,
      temperature: 0.7,
      max_tokens: 800
    });

    const assistantMessage = completion.choices[0].message.content;

    session.conversationHistory.push({
      role: 'assistant',
      content: assistantMessage,
      timestamp: new Date()
    });

    await this.updateSessionActivity(sessionToken);

    const taskSuggestions = await this.analyzeTaskSuggestions(assistantMessage, session.tasks);

    return {
      message: assistantMessage,
      taskSuggestions,
      sessionActive: true
    };
  }

  async analyzeTaskSuggestions(message, tasks) {
    const lowerMessage = message.toLowerCase();
    const suggestions = [];

    if (lowerMessage.includes('i-9') || lowerMessage.includes('identity') || lowerMessage.includes('work authorization')) {
      const i9Task = tasks.find(task => task.task_type === 'i9');
      if (i9Task && i9Task.status !== 'completed') {
        suggestions.push({
          type: 'task',
          taskId: i9Task.id,
          taskName: 'I-9 Employment Verification',
          action: 'start',
          description: 'Complete I-9 form with required documents'
        });
      }
    }

    if (lowerMessage.includes('w-4') || lowerMessage.includes('tax') || lowerMessage.includes('withholding')) {
      const w4Task = tasks.find(task => task.task_type === 'w4');
      if (w4Task && w4Task.status !== 'completed') {
        suggestions.push({
          type: 'task',
          taskId: w4Task.id,
          taskName: 'W-4 Tax Withholding',
          action: 'start',
          description: 'Complete federal and state tax withholding forms'
        });
      }
    }

    if (lowerMessage.includes('direct deposit') || lowerMessage.includes('bank') || lowerMessage.includes('paycheck')) {
      const ddTask = tasks.find(task => task.task_type === 'direct_deposit');
      if (ddTask && ddTask.status !== 'completed') {
        suggestions.push({
          type: 'task',
          taskId: ddTask.id,
          taskName: 'Direct Deposit Setup',
          action: 'start',
          description: 'Set up direct deposit for your paycheck'
        });
      }
    }

    if (lowerMessage.includes('benefits') || lowerMessage.includes('insurance') || lowerMessage.includes('health')) {
      const benefitsTask = tasks.find(task => task.task_type === 'benefits');
      if (benefitsTask && benefitsTask.status !== 'completed') {
        suggestions.push({
          type: 'task',
          taskId: benefitsTask.id,
          taskName: 'Benefits Enrollment',
          action: 'start',
          description: 'Review and select your benefit options'
        });
      }
    }

    return suggestions;
  }

  async updateSessionActivity(sessionToken) {
    const query = `
      UPDATE onboarding_sessions 
      SET last_activity = CURRENT_TIMESTAMP
      WHERE session_token = $1
    `;

    try {
      await pool.query(query, [sessionToken]);
    } catch (error) {
      console.error('Failed to update session activity:', error);
    }
  }

  async endSession(sessionToken) {
    const session = this.employeeSessions.get(sessionToken);
    if (!session) {
      throw new Error('Invalid session token');
    }

    const query = `
      UPDATE onboarding_sessions 
      SET status = 'completed', completed_at = CURRENT_TIMESTAMP
      WHERE session_token = $1
    `;

    try {
      await pool.query(query, [sessionToken]);
      this.employeeSessions.delete(sessionToken);
    } catch (error) {
      throw new Error(`Failed to end session: ${error.message}`);
    }
  }

  async getTaskGuidance(taskType, employeeId) {
    const taskGuidance = {
      i9: {
        title: 'I-9 Employment Verification',
        description: 'We need to verify your identity and work authorization.',
        documents: [
          'List A: Passport OR',
          'List B: Driver\'s license/state ID AND List C: Social Security card/birth certificate'
        ],
        steps: [
          'Bring original documents to orientation',
          'Complete Section 1 of the I-9 form',
          'HR will complete Section 2 with your documents'
        ],
        deadline: 'Must be completed by first day of work'
      },
      w4: {
        title: 'W-4 Tax Withholding',
        description: 'Set up your federal and state tax withholding for your paycheck.',
        steps: [
          'Complete federal W-4 form',
          'Complete state tax withholding form',
          'Consider filing status and allowances carefully'
        ],
        deadline: 'Due within first 3 days of employment'
      },
      direct_deposit: {
        title: 'Direct Deposit Setup',
        description: 'Set up direct deposit for faster access to your paycheck.',
        documents: [
          'Bank account number',
          'Bank routing number',
          'Voided check or bank statement'
        ],
        steps: [
          'Fill out direct deposit form',
          'Attach voided check or bank documentation',
          'Submit to HR department'
        ],
        deadline: 'Recommended before first paycheck'
      },
      background_check: {
        title: 'Background Check Consent',
        description: 'Healthcare facilities require background checks for all staff.',
        steps: [
          'Complete background check authorization form',
          'Provide required personal information',
          'Allow 3-5 business days for processing'
        ],
        deadline: 'Must be completed before start date'
      },
      medical_screening: {
        title: 'Medical Screening Requirements',
        description: 'Healthcare compliance requirements for your safety and patients.',
        requirements: [
          'TB test (annual requirement)',
          'Hepatitis B vaccine or declination',
          'COVID-19 vaccination (varies by hospital)',
          'Flu vaccine (seasonal)'
        ],
        steps: [
          'Provide vaccination records',
          'Complete TB screening questionnaire',
          'Schedule any needed tests/vaccinations'
        ],
        deadline: 'Must be completed before patient contact'
      }
    };

    return taskGuidance[taskType] || null;
  }
}

export default new OnboardingAgent();