# Partner A Workday Agent

A comprehensive AI-powered onboarding system for Partner A janitorial services, integrating with Workday to streamline employee onboarding for healthcare facilities.

## Architecture

- **Frontend**: Vue.js 3 with TypeScript
- **Backend**: Node.js with Express
- **Database**: PostgreSQL
- **Integration**: Workday API
- **AI**: OpenAI GPT-4 for conversational onboarding

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 13+
- Workday API credentials
- OpenAI API key

### Installation

1. **Clone and setup**
```bash
cd workday-agent
npm run setup
```

2. **Environment Configuration**
```bash
cd backend
cp .env.example .env
# Edit .env with your credentials
```

3. **Database Setup**
```bash
cd backend
npm run db:migrate
```

4. **Start Development Servers**
```bash
# From root directory
npm run dev
```

The application will be available at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

## Key Features

### AI-Powered Onboarding Assistant
- Conversational interface for new employees
- Personalized task guidance
- Real-time progress tracking
- Document upload assistance

### Workday Integration
- Employee creation and management
- Onboarding process initiation
- Task status synchronization
- Document management

### Healthcare Compliance
- Medical screening tracking
- Background check coordination
- Vaccination requirements
- Annual compliance monitoring

### Partner Coordination
- Real-time status for hospital partners
- Document handoff systems
- SLA monitoring
- Outcome reporting

## API Endpoints

### Authentication
- `POST /api/auth/login`

### Employees
- `POST /api/employees/sessions/start` - Start onboarding session
- `POST /api/employees/chat` - Chat with AI assistant
- `GET /api/employees/:id/status` - Get employee onboarding status

### Workday Integration
- `POST /api/workday/employees` - Create employee in Workday
- `GET /api/workday/employees/:id` - Get employee from Workday
- `POST /api/workday/employees/:id/onboarding` - Initiate onboarding
- `GET /api/workday/employees/:id/tasks` - Get onboarding tasks

### Documents
- `POST /api/documents/upload` - Upload document
- `GET /api/documents/employee/:id` - Get employee documents
- `GET /api/documents/:id/download` - Download document
- `PUT /api/documents/:id/verify` - Verify document

## Database Schema

The system uses PostgreSQL with the following key tables:
- `employees` - Employee information and work assignments
- `onboarding_tasks` - Individual onboarding tasks and status
- `documents` - Uploaded documents with verification status
- `compliance_requirements` - Healthcare compliance tracking
- `partners` - Partner information (employer and hospital)
- `onboarding_sessions` - AI assistant session data
- `audit_log` - Complete audit trail

## Deployment

### Production Build
```bash
npm run build
npm start
```

### Environment Variables
See `backend/.env.example` for all required configuration options.

## Security Features

- JWT-based authentication
- Role-based access control
- PII encryption
- Complete audit logging
- Secure file handling
- Rate limiting

## Compliance

- SOC 2 Type II ready
- HIPAA compliant
- GDPR data subject rights
- EEOC-compliant data handling

## Support

For technical support or questions:
- Create an issue in this repository
- Contact the development team

## License

MIT License - see LICENSE file for details