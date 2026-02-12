import { defineStore } from 'pinia'

export const useOnboardingStore = defineStore('onboarding', {
  state: () => ({
    session: null,
    tasks: [],
    documents: [],
    progress: null
  }),
  
  getters: {
    isSessionActive: (state) => !!state.session,
    completedTasksCount: (state) => state.tasks.filter(task => task.status === 'completed').length,
    totalTasksCount: (state) => state.tasks.length,
    progressPercentage: (state) => {
      return state.tasks.length > 0 
        ? Math.round((state.completedTasksCount / state.totalTasksCount) * 100)
        : 0
    }
  },
  
  actions: {
    setSession(sessionData) {
      this.session = sessionData
    },
    
    updateTasks(tasks) {
      this.tasks = tasks
    },
    
    updateTaskStatus(taskId, status) {
      const task = this.tasks.find(t => t.id === taskId)
      if (task) {
        task.status = status
      }
    },
    
    addDocument(document) {
      this.documents.push(document)
    },
    
    updateDocumentStatus(documentId, status) {
      const document = this.documents.find(d => d.id === documentId)
      if (document) {
        document.status = status
      }
    }
  }
})