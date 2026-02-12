import pool from '../database/connection.js';

class Employee {
  static async create(employeeData) {
    const {
      workdayWorkerId,
      firstName,
      lastName,
      email,
      phone,
      dateOfBirth,
      address,
      emergencyContactName,
      emergencyContactPhone,
      hireDate,
      startDate,
      partnerAId,
      partnerBId,
      positionTitle,
      department,
      hourlyRate
    } = employeeData;

    const query = `
      INSERT INTO employees (
        workday_worker_id, first_name, last_name, email, phone, 
        date_of_birth, address, emergency_contact_name, emergency_contact_phone,
        hire_date, start_date, partner_a_id, partner_b_id, 
        position_title, department, hourly_rate
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16
      ) RETURNING *
    `;

    const values = [
      workdayWorkerId, firstName, lastName, email, phone,
      dateOfBirth, address, emergencyContactName, emergencyContactPhone,
      hireDate, startDate, partnerAId, partnerBId,
      positionTitle, department, hourlyRate
    ];

    try {
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      throw new Error(`Failed to create employee: ${error.message}`);
    }
  }

  static async findById(id) {
    const query = `
      SELECT e.*, 
             pa.name as partner_a_name,
             pb.name as partner_b_name
      FROM employees e
      LEFT JOIN partners pa ON e.partner_a_id = pa.id
      LEFT JOIN partners pb ON e.partner_b_id = pb.id
      WHERE e.id = $1
    `;

    try {
      const result = await pool.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      throw new Error(`Failed to find employee: ${error.message}`);
    }
  }

  static async findByWorkdayId(workdayWorkerId) {
    const query = `
      SELECT e.*, 
             pa.name as partner_a_name,
             pb.name as partner_b_name
      FROM employees e
      LEFT JOIN partners pa ON e.partner_a_id = pa.id
      LEFT JOIN partners pb ON e.partner_b_id = pb.id
      WHERE e.workday_worker_id = $1
    `;

    try {
      const result = await pool.query(query, [workdayWorkerId]);
      return result.rows[0];
    } catch (error) {
      throw new Error(`Failed to find employee by Workday ID: ${error.message}`);
    }
  }

  static async findByPartner(partnerId, status = null) {
    let query = `
      SELECT e.*, 
             pa.name as partner_a_name,
             pb.name as partner_b_name
      FROM employees e
      LEFT JOIN partners pa ON e.partner_a_id = pa.id
      LEFT JOIN partners pb ON e.partner_b_id = pb.id
      WHERE e.partner_a_id = $1 OR e.partner_b_id = $1
    `;
    const values = [partnerId];

    if (status) {
      query += ' AND e.status = $2';
      values.push(status);
    }

    query += ' ORDER BY e.created_at DESC';

    try {
      const result = await pool.query(query, values);
      return result.rows;
    } catch (error) {
      throw new Error(`Failed to find employees by partner: ${error.message}`);
    }
  }

  static async updateStatus(id, status) {
    const query = `
      UPDATE employees 
      SET status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING *
    `;

    try {
      const result = await pool.query(query, [status, id]);
      return result.rows[0];
    } catch (error) {
      throw new Error(`Failed to update employee status: ${error.message}`);
    }
  }

  static async getOnboardingProgress(id) {
    const query = `
      SELECT 
        COUNT(*) as total_tasks,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_tasks,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_tasks,
        COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_tasks,
        COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_tasks
      FROM onboarding_tasks 
      WHERE employee_id = $1
    `;

    try {
      const result = await pool.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      throw new Error(`Failed to get onboarding progress: ${error.message}`);
    }
  }

  static async getOnboardingTasks(id) {
    const query = `
      SELECT * FROM onboarding_tasks 
      WHERE employee_id = $1 
      ORDER BY due_date ASC, created_at ASC
    `;

    try {
      const result = await pool.query(query, [id]);
      return result.rows;
    } catch (error) {
      throw new Error(`Failed to get onboarding tasks: ${error.message}`);
    }
  }
}

export default Employee;