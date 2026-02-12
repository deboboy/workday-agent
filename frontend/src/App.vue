<template>
  <div id="app">
    <header class="app-header">
      <div class="container">
        <h1>Partner A - Workday Onboarding Agent</h1>
        <p>Janitorial Staff Onboarding for Healthcare Facilities</p>
      </div>
    </header>
    
    <main class="main-content">
      <RouterView />
    </main>
    
    <footer class="app-footer">
      <div class="container">
        <p>&copy; 2024 Partner A Janitorial Services. All rights reserved.</p>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { RouterView } from 'vue-router'
</script>

<style scoped>
.app-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 2rem 0;
  text-align: center;
}

.app-header h1 {
  margin: 0;
  font-size: 2.5rem;
  font-weight: 300;
}

.app-header p {
  margin: 0.5rem 0 0 0;
  opacity: 0.9;
}

.main-content {
  min-height: calc(100vh - 200px);
  padding: 2rem 0;
}

.app-footer {
  background: #f8f9fa;
  padding: 1rem 0;
  text-align: center;
  color: #6c757d;
  border-top: 1px solid #e9ecef;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem;
}
</style>
