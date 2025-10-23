// Attack Kit Integration Manager
// Auto-generated based on your project-config.json

const enabledServices = [];

class IntegrationManager {
  constructor() {
    this.services = {};
    this.loadServices();
  }
  
  loadServices() {
    enabledServices.forEach(service => {
      try {
        this.services[service] = require('./' + service);
        console.log('✓ Loaded ' + service + ' integration');
      } catch (error) {
        console.warn('⚠️ Could not load ' + service + ' integration');
      }
    });
  }
  
  getService(name) {
    return this.services[name];
  }
}

module.exports = new IntegrationManager();
