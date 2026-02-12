import express from 'express';
import { body, validationResult } from 'express-validator';
import onboardingAgent from '../services/onboardingAgent.js';
import Employee from '../models/Employee.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

router.post('/sessions/start', [
  body('employeeId').isUUID().withMessage('Valid employee ID required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { employeeId, email } = req.body;
    
    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        error: 'Employee not found'
      });
    }

    if (employee.email.toLowerCase() !== email.toLowerCase()) {
      return res.status(401).json({
        success: false,
        error: 'Email does not match our records'
      });
    }

    const sessionToken = uuidv4();
    
    const sessionData = await onboardingAgent.startOnboardingSession(employeeId, sessionToken);
    
    res.status(201).json({
      success: true,
      data: sessionData,
      message: 'Onboarding session started successfully'
    });
  } catch (error) {
    console.error('Session start error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to start onboarding session',
      details: error.message
    });
  }
});

router.post('/chat', [
  body('sessionToken').notEmpty().trim(),
  body('message').isLength({ min: 1, max: 1000 }).trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { sessionToken, message } = req.body;
    
    const response = await onboardingAgent.processMessage(sessionToken, message);
    
    res.json({
      success: true,
      data: response
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process message',
      details: error.message
    });
  }
});

router.get('/tasks/:taskType/guidance', async (req, res) => {
  try {
    const { taskType } = req.params;
    const { employeeId } = req.query;
    
    if (!employeeId) {
      return res.status(400).json({
        success: false,
        error: 'Employee ID required'
      });
    }

    const guidance = await onboardingAgent.getTaskGuidance(taskType, employeeId);
    
    if (!guidance) {
      return res.status(404).json({
        success: false,
        error: 'Task guidance not found'
      });
    }

    res.json({
      success: true,
      data: guidance
    });
  } catch (error) {
    console.error('Task guidance error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get task guidance',
      details: error.message
    });
  }
});

router.post('/sessions/:sessionToken/end', async (req, res) => {
  try {
    const { sessionToken } = req.params;
    
    await onboardingAgent.endSession(sessionToken);
    
    res.json({
      success: true,
      message: 'Onboarding session ended successfully'
    });
  } catch (error) {
    console.error('Session end error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to end onboarding session',
      details: error.message
    });
  }
});

router.get('/employees/:employeeId/status', async (req, res) => {
  try {
    const { employeeId } = req.params;
    
    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        error: 'Employee not found'
      });
    }

    const tasks = await Employee.getOnboardingTasks(employeeId);
    const progress = await Employee.getOnboardingProgress(employeeId);
    
    res.json({
      success: true,
      data: {
        employee,
        tasks,
        progress
      }
    });
  } catch (error) {
    console.error('Employee status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get employee status',
      details: error.message
    });
  }
});

export default router;