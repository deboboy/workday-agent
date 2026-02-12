import axios from 'axios';

class WorkdayService {
  constructor() {
    this.baseURL = process.env.WORKDAY_BASE_URL;
    this.tenant = process.env.WORKDAY_TENANT;
    this.clientId = process.env.WORKDAY_CLIENT_ID;
    this.clientSecret = process.env.WORKDAY_CLIENT_SECRET;
    this.accessToken = null;
    this.tokenExpiry = null;
  }

  async getAccessToken() {
    if (this.accessToken && this.tokenExpiry > Date.now()) {
      return this.accessToken;
    }

    try {
      const response = await axios.post(`${this.baseURL}/ccx/oauth2/${this.tenant}/token`, 
        new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: this.clientId,
          client_secret: this.clientSecret
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        }
      );

      this.accessToken = response.data.access_token;
      this.tokenExpiry = Date.now() + (response.data.expires_in * 1000);
      
      return this.accessToken;
    } catch (error) {
      throw new Error(`Failed to get Workday access token: ${error.message}`);
    }
  }

  async makeRequest(endpoint, options = {}) {
    const token = await this.getAccessToken();
    const defaultOptions = {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...options.headers
      }
    };

    try {
      const response = await axios(`${this.baseURL}${endpoint}`, {
        ...defaultOptions,
        ...options
      });
      return response.data;
    } catch (error) {
      console.error('Workday API Error:', error.response?.data || error.message);
      throw error;
    }
  }

  async createEmployee(employeeData) {
    const endpoint = `/ccx/api/v2/${this.tenant}/workers`;
    const workdayData = {
      workerData: {
        personalInfo: {
          nameData: {
            legalNameData: {
              firstName: employeeData.firstName,
              lastName: employeeData.lastName
            }
          },
          contactData: {
            emailAddresses: [{
              emailDescriptor: 'WORK',
              emailUri: employeeData.email
            }],
              phoneNumbers: employeeData.phone ? [{
              phoneDescriptor: 'WORK',
              phoneNumber: employeeData.phone
            }] : []
          },
          birthDate: employeeData.dateOfBirth
        },
        employmentDetails: {
          hireDate: employeeData.hireDate,
          startDate: employeeData.startDate,
          positionTitle: employeeData.positionTitle,
          businessSiteSummary: {
            name: employeeData.workLocation
          }
        },
        compensationDetails: {
          payRateData: {
            basePayRate: {
              amountData: {
                amount: employeeData.hourlyRate,
                currencyCode: 'USD'
              }
            }
          }
        }
      }
    };

    return await this.makeRequest(endpoint, {
      method: 'POST',
      data: workdayData
    });
  }

  async getEmployee(workerId) {
    const endpoint = `/ccx/api/v2/${this.tenant}/workers/${workerId}`;
    return await this.makeRequest(endpoint);
  }

  async updateEmployee(workerId, updateData) {
    const endpoint = `/ccx/api/v2/${this.tenant}/workers/${workerId}`;
    return await this.makeRequest(endpoint, {
      method: 'PUT',
      data: updateData
    });
  }

  async initiateOnboarding(workerId) {
    const endpoint = `/ccx/api/v2/${this.tenant}/onboardingProcesses`;
    const onboardingData = {
      workerReference: {
        id: [{ value: workerId }]
      },
      onboardingProcessTemplate: {
        id: [{ value: 'Standard_Janitorial_Onboarding' }]
      }
    };

    return await this.makeRequest(endpoint, {
      method: 'POST',
      data: onboardingData
    });
  }

  async getOnboardingTasks(workerId) {
    const endpoint = `/ccx/api/v2/${this.tenant}/onboardingTasks?worker=${workerId}`;
    return await this.makeRequest(endpoint);
  }

  async updateOnboardingTask(taskId, status, notes = '') {
    const endpoint = `/ccx/api/v2/${this.tenant}/onboardingTasks/${taskId}`;
    const updateData = {
      taskStatus: status,
      notes: notes
    };

    return await this.makeRequest(endpoint, {
      method: 'PUT',
      data: updateData
    });
  }

  async uploadDocument(workerId, documentData, fileBuffer) {
    const token = await this.getAccessToken();
    
    const formData = new FormData();
    formData.append('file', fileBuffer);
    formData.append('workerId', workerId);
    formData.append('documentType', documentData.documentType);
    formData.append('description', documentData.description);

    try {
      const response = await axios.post(`${this.baseURL}/ccx/api/v2/${this.tenant}/documents`, 
        formData,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      return response.data;
    } catch (error) {
      console.error('Workday document upload error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getBenefitsEnrollments(workerId) {
    const endpoint = `/ccx/api/v2/${this.tenant}/benefitsEnrollments?worker=${workerId}`;
    return await this.makeRequest(endpoint);
  }

  async enrollInBenefits(workerId, benefitElections) {
    const endpoint = `/ccx/api/v2/${this.tenant}/benefitsEnrollments`;
    const enrollmentData = {
      workerReference: {
        id: [{ value: workerId }]
      },
      benefitElections: benefitElections
    };

    return await this.makeRequest(endpoint, {
      method: 'POST',
      data: enrollmentData
    });
  }
}

export default new WorkdayService();