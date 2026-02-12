<template>
  <div class="onboarding-dashboard">
    <div class="container">
      <div class="row">
        <div class="col-md-8">
          <div class="chat-container">
            <div class="chat-header">
              <h3>AI Onboarding Assistant</h3>
              <span v-if="sessionActive" class="status-badge active">Session Active</span>
              <span v-else class="status-badge">Inactive</span>
            </div>
            
            <div class="chat-messages" ref="messagesContainer">
              <div 
                v-for="message in messages" 
                :key="message.id"
                :class="['message', message.type]"
              >
                <div class="message-content">{{ message.content }}</div>
                <div class="message-time">{{ formatTime(message.timestamp) }}</div>
              </div>
              
              <div v-if="loading" class="message assistant">
                <div class="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
            
            <div class="chat-input">
              <div class="input-group">
                <input 
                  v-model="currentMessage"
                  @keyup.enter="sendMessage"
                  type="text" 
                  class="form-control"
                  placeholder="Type your message here..."
                  :disabled="loading || !sessionActive"
                >
                <button 
                  @click="sendMessage"
                  class="btn btn-primary"
                  :disabled="loading || !sessionActive || !currentMessage.trim()"
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        </div>
        
        <div class="col-md-4">
          <div class="task-panel">
            <div class="panel-header">
              <h4>Your Onboarding Tasks</h4>
              <div class="progress-info">
                <div class="progress-circle">
                  <span class="progress-text">{{ Math.round(progressPercentage) }}%</span>
                </div>
              </div>
            </div>
            
            <div class="task-list">
              <div 
                v-for="task in tasks" 
                :key="task.id"
                :class="['task-item', task.status]"
                @click="selectTask(task)"
              >
                <div class="task-icon">
                  <i :class="getTaskIcon(task.status)"></i>
                </div>
                <div class="task-content">
                  <div class="task-name">{{ task.task_name }}</div>
                  <div class="task-deadline" v-if="task.due_date">
                    Due: {{ formatDate(task.due_date) }}
                  </div>
                </div>
                <div class="task-status">
                  <span :class="['status-badge', task.status]">
                    {{ formatStatus(task.status) }}
                  </span>
                </div>
              </div>
            </div>
            
            <div class="action-buttons">
              <button 
                @click="uploadDocument"
                class="btn btn-outline-primary btn-sm"
                :disabled="!sessionActive"
              >
                <i class="fas fa-upload"></i> Upload Document
              </button>
              <button 
                @click="getTaskHelp"
                class="btn btn-outline-secondary btn-sm"
                :disabled="!sessionActive"
              >
                <i class="fas fa-question-circle"></i> Get Help
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Session Start Modal -->
    <div v-if="!sessionActive" class="modal-overlay">
      <div class="modal-content">
        <h3>Start Your Onboarding Session</h3>
        <p>Please verify your information to begin the onboarding process.</p>
        
        <form @submit.prevent="startSession">
          <div class="form-group">
            <label for="email">Email Address</label>
            <input 
              v-model="sessionForm.email"
              type="email" 
              id="email"
              class="form-control"
              required
            >
          </div>
          
          <div class="form-group">
            <label for="employeeId">Employee ID</label>
            <input 
              v-model="sessionForm.employeeId"
              type="text" 
              id="employeeId"
              class="form-control"
              required
            >
          </div>
          
          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="loading">
              <span v-if="loading">Starting...</span>
              <span v-else>Start Onboarding</span>
            </button>
          </div>
        </form>
      </div>
    </div>
    
    <!-- File Upload Modal -->
    <div v-if="showUploadModal" class="modal-overlay">
      <div class="modal-content">
        <h3>Upload Document</h3>
        
        <form @submit.prevent="handleFileUpload">
          <div class="form-group">
            <label for="documentType">Document Type</label>
            <select v-model="uploadForm.documentType" id="documentType" class="form-control" required>
              <option value="">Select document type...</option>
              <option value="i9_document">I-9 Document</option>
              <option value="w4_form">W-4 Form</option>
              <option value="direct_deposit_form">Direct Deposit Form</option>
              <option value="background_check">Background Check</option>
              <option value="medical_certificate">Medical Certificate</option>
              <option value="certification">Certification</option>
            </select>
          </div>
          
          <div class="form-group">
            <label for="fileInput">Select File</label>
            <input 
              ref="fileInput"
              type="file" 
              id="fileInput"
              class="form-control"
              @change="handleFileSelect"
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              required
            >
          </div>
          
          <div class="form-group">
            <label for="description">Description (Optional)</label>
            <textarea 
              v-model="uploadForm.description"
              id="description"
              class="form-control"
              rows="3"
            ></textarea>
          </div>
          
          <div class="form-actions">
            <button type="button" @click="showUploadModal = false" class="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" class="btn btn-primary" :disabled="!uploadForm.file">
              Upload
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { useOnboardingStore } from '@/stores/onboarding'

const onboardingStore = useOnboardingStore()

const sessionActive = ref(false)
const loading = ref(false)
const currentMessage = ref('')
const messages = ref([])
const tasks = ref([])
const sessionToken = ref('')
const showUploadModal = ref(false)

const sessionForm = ref({
  email: '',
  employeeId: ''
})

const uploadForm = ref({
  documentType: '',
  file: null,
  description: ''
})

const messagesContainer = ref(null)

const progressPercentage = computed(() => {
  const completedTasks = tasks.value.filter(task => task.status === 'completed').length
  return tasks.value.length > 0 ? (completedTasks / tasks.value.length) * 100 : 0
})

const startSession = async () => {
  loading.value = true
  
  try {
    const response = await fetch('/api/employees/sessions/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(sessionForm.value)
    })
    
    const data = await response.json()
    
    if (data.success) {
      sessionActive.value = true
      sessionToken.value = data.data.sessionToken
      tasks.value = data.data.tasks
      
      messages.value.push({
        id: Date.now(),
        type: 'assistant',
        content: data.data.welcomeMessage,
        timestamp: new Date()
      })
      
      scrollToBottom()
    } else {
      alert(data.error || 'Failed to start session')
    }
  } catch (error) {
    console.error('Session start error:', error)
    alert('Failed to start session. Please try again.')
  } finally {
    loading.value = false
  }
}

const sendMessage = async () => {
  if (!currentMessage.value.trim() || loading.value) return
  
  const userMessage = currentMessage.value.trim()
  currentMessage.value = ''
  
  messages.value.push({
    id: Date.now(),
    type: 'user',
    content: userMessage,
    timestamp: new Date()
  })
  
  scrollToBottom()
  
  loading.value = true
  
  try {
    const response = await fetch('/api/employees/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        sessionToken: sessionToken.value,
        message: userMessage
      })
    })
    
    const data = await response.json()
    
    if (data.success) {
      messages.value.push({
        id: Date.now() + 1,
        type: 'assistant',
        content: data.data.message,
        timestamp: new Date()
      })
      
      if (data.data.taskSuggestions?.length > 0) {
        tasks.value = tasks.value.map(task => {
          const suggestion = data.data.taskSuggestions.find(s => s.taskId === task.id)
          return suggestion ? { ...task, ...suggestion } : task
        })
      }
      
      scrollToBottom()
    } else {
      messages.value.push({
        id: Date.now() + 1,
        type: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date()
      })
    }
  } catch (error) {
    console.error('Chat error:', error)
    messages.value.push({
      id: Date.now() + 1,
      type: 'assistant',
      content: 'Sorry, I encountered an error. Please try again.',
      timestamp: new Date()
    })
  } finally {
    loading.value = false
  }
}

const selectTask = (task) => {
  if (task.action) {
    currentMessage.value = `Help me with ${task.task_name}`
    sendMessage()
  }
}

const uploadDocument = () => {
  showUploadModal.value = true
}

const getTaskHelp = () => {
  currentMessage.value = 'What tasks do I need to complete?'
  sendMessage()
}

const handleFileSelect = (event) => {
  uploadForm.value.file = event.target.files[0]
}

const handleFileUpload = async () => {
  const formData = new FormData()
  formData.append('document', uploadForm.value.file)
  formData.append('documentType', uploadForm.value.documentType)
  formData.append('employeeId', sessionForm.value.employeeId)
  if (uploadForm.value.description) {
    formData.append('description', uploadForm.value.description)
  }
  
  try {
    const response = await fetch('/api/documents/upload', {
      method: 'POST',
      body: formData
    })
    
    const data = await response.json()
    
    if (data.success) {
      messages.value.push({
        id: Date.now(),
        type: 'assistant',
        content: `Document "${uploadForm.value.file.name}" uploaded successfully! I'll review it and let you know if anything else is needed.`,
        timestamp: new Date()
      })
      
      showUploadModal.value = false
      uploadForm.value = { documentType: '', file: null, description: '' }
    } else {
      alert(data.error || 'Failed to upload document')
    }
  } catch (error) {
    console.error('Upload error:', error)
    alert('Failed to upload document. Please try again.')
  }
}

const scrollToBottom = async () => {
  await nextTick()
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

const formatTime = (timestamp) => {
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  })
}

const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

const formatStatus = (status) => {
  const statusMap = {
    pending: 'Pending',
    in_progress: 'In Progress',
    completed: 'Completed',
    rejected: 'Rejected'
  }
  return statusMap[status] || status
}

const getTaskIcon = (status) => {
  const iconMap = {
    pending: 'far fa-circle',
    in_progress: 'fas fa-spinner',
    completed: 'fas fa-check-circle',
    rejected: 'fas fa-exclamation-circle'
  }
  return iconMap[status] || 'far fa-circle'
}

onMounted(() => {
  // Auto-focus email input when component mounts
  const emailInput = document.getElementById('email')
  if (emailInput) {
    emailInput.focus()
  }
})
</script>

<style scoped>
.onboarding-dashboard {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 1rem;
}

.chat-container {
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  height: 600px;
  display: flex;
  flex-direction: column;
}

.chat-header {
  background: #f8f9fa;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid #e9ecef;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chat-header h3 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
}

.status-badge {
  padding: 0.25rem 0.75rem;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 500;
}

.status-badge.active {
  background: #d4edda;
  color: #155724;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.message {
  max-width: 80%;
}

.message.user {
  align-self: flex-end;
}

.message.user .message-content {
  background: #007bff;
  color: white;
  border-radius: 18px 18px 4px 18px;
}

.message.assistant {
  align-self: flex-start;
}

.message.assistant .message-content {
  background: #f8f9fa;
  color: #333;
  border-radius: 18px 18px 18px 4px;
  border: 1px solid #e9ecef;
}

.message-content {
  padding: 0.75rem 1rem;
  margin-bottom: 0.25rem;
}

.message-time {
  font-size: 0.75rem;
  color: #6c757d;
  padding: 0 0.5rem;
}

.typing-indicator {
  display: flex;
  gap: 4px;
  padding: 1rem;
}

.typing-indicator span {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #6c757d;
  animation: typing 1.4s infinite ease-in-out;
}

.typing-indicator span:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-indicator span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typing {
  0%, 80%, 100% {
    transform: scale(0.8);
    opacity: 0.5;
  }
  40% {
    transform: scale(1);
    opacity: 1;
  }
}

.chat-input {
  padding: 1rem 1.5rem;
  border-top: 1px solid #e9ecef;
}

.input-group {
  display: flex;
  gap: 0.5rem;
}

.input-group input {
  flex: 1;
}

.task-panel {
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  padding: 1.5rem;
  height: 600px;
  display: flex;
  flex-direction: column;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.panel-header h4 {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 600;
}

.progress-circle {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: conic-gradient(#007bff 0deg, #007bff calc(var(--progress, 0) * 3.6deg), #e9ecef calc(var(--progress, 0) * 3.6deg));
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.progress-circle::before {
  content: '';
  position: absolute;
  width: 50px;
  height: 50px;
  background: white;
  border-radius: 50%;
}

.progress-text {
  position: relative;
  font-weight: 600;
  color: #007bff;
  z-index: 1;
}

.task-list {
  flex: 1;
  overflow-y: auto;
  margin-bottom: 1rem;
}

.task-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.2s;
  border: 1px solid #e9ecef;
  margin-bottom: 0.5rem;
}

.task-item:hover {
  background: #f8f9fa;
}

.task-item.completed {
  background: #d4edda;
  border-color: #c3e6cb;
}

.task-icon {
  font-size: 1.2rem;
}

.task-content {
  flex: 1;
}

.task-name {
  font-weight: 500;
  margin-bottom: 0.25rem;
}

.task-deadline {
  font-size: 0.75rem;
  color: #6c757d;
}

.status-badge {
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  font-size: 0.7rem;
  font-weight: 500;
}

.status-badge.pending {
  background: #fff3cd;
  color: #856404;
}

.status-badge.in_progress {
  background: #cce5ff;
  color: #004085;
}

.status-badge.completed {
  background: #d4edda;
  color: #155724;
}

.action-buttons {
  display: flex;
  gap: 0.5rem;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 12px;
  padding: 2rem;
  max-width: 500px;
  width: 90%;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-content h3 {
  margin-top: 0;
  margin-bottom: 1rem;
}

.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.form-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
  margin-top: 1.5rem;
}

.btn {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: #007bff;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #0056b3;
}

.btn-secondary {
  background: #6c757d;
  color: white;
}

.btn-secondary:hover {
  background: #545b62;
}

.btn-outline-primary {
  background: transparent;
  color: #007bff;
  border: 1px solid #007bff;
}

.btn-outline-primary:hover:not(:disabled) {
  background: #007bff;
  color: white;
}

.btn-outline-secondary {
  background: transparent;
  color: #6c757d;
  border: 1px solid #6c757d;
}

.btn-outline-secondary:hover:not(:disabled) {
  background: #6c757d;
  color: white;
}

.btn-sm {
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
}

.form-control {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ced4da;
  border-radius: 4px;
  font-size: 1rem;
}

.form-control:focus {
  outline: none;
  border-color: #007bff;
  box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25);
}

.row {
  display: flex;
  gap: 1rem;
}

.col-md-8 {
  flex: 2;
}

.col-md-4 {
  flex: 1;
}

@media (max-width: 768px) {
  .row {
    flex-direction: column;
  }
  
  .chat-container,
  .task-panel {
    height: 400px;
  }
}
</style>