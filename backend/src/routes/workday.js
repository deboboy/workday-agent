import express from 'express';
import { body, validationResult } from 'express-validator';
import workdayService from '../services/workdayService.js';

const router = express.Router();

router.post('/employees', [
  body('firstName').notEmpty().trim(),
  body('lastName').notEmpty().trim(),
  body('email').isEmail().normalizeEmail(),
  body('hireDate').isISO8601().toDate(),
  body('startDate').isISO8601().toDate(),
  body('positionTitle').notEmpty().trim(),
  body('hourlyRate').isFloat({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const employeeData = req.body;
    const result = await workdayService.createEmployee(employeeData);
    
    res.status(201).json({
      success: true,
      data: result,
      message: 'Employee created successfully in Workday'
    });
  } catch (error) {
    console.error('Workday employee creation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create employee in Workday',
      details: error.response?.data || error.message
    });
  }
});

router.get('/employees/:workerId', async (req, res) => {
  try {
    const { workerId } = req.params;
    const employee = await workdayService.getEmployee(workerId);
    
    res.json({
      success: true,
      data: employee
    });
  } catch (error) {
    console.error('Workday employee fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch employee from Workday',
      details: error.response?.data || error.message
    });
  }
});

router.post('/employees/:workerId/onboarding', async (req, res) => {
  try {
    const { workerId } = req.params;
    const result = await workdayService.initiateOnboarding(workerId);
    
    res.status(201).json({
      success: true,
      data: result,
      message: 'Onboarding process initiated in Workday'
    });
  } catch (error) {
    console.error('Workday onboarding initiation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to initiate onboarding in Workday',
      details: error.response?.data || error.message
    });
  }
});

router.get('/employees/:workerId/tasks', async (req, res) => {
  try {
    const { workerId } = req.params;
    const tasks = await workdayService.getOnboardingTasks(workerId);
    
    res.json({
      success: true,
      data: tasks
    });
  } catch (error) {
    console.error('Workday tasks fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch onboarding tasks from Workday',
      details: error.response?.data || error.message
    });
  }
});

router.put('/tasks/:taskId', [
  body('status').isIn(['pending', 'in_progress', 'completed', 'rejected']),
  body('notes').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { taskId } = req.params;
    const { status, notes } = req.body;
    
    const result = await workdayService.updateOnboardingTask(taskId, status, notes);
    
    res.json({
      success: true,
      data: result,
      message: 'Task status updated successfully'
    });
  } catch (error) {
    console.error('Workday task update error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update task in Workday',
      details: error.response?.data || error.message
    });
  }
});

router.post('/employees/:workerId/documents', async (req, res) => {
  try {
    const { workerId } = req.params;
    const documentData = req.body;
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const result = await workdayService.uploadDocument(
      workerId, 
      documentData, 
      req.file.buffer
    );
    
    res.status(201).json({
      success: true,
      data: result,
      message: 'Document uploaded successfully to Workday'
    });
  } catch (error) {
    console.error('Workday document upload error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to upload document to Workday',
      details: error.response?.data || error.message
    });
  }
});

export default router;