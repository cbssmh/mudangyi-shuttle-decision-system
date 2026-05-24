// services/congestionService.js

async function getCongestionStatus() {
  return {
    level: "보통",  
    count: 12,       
    updatedAt: new Date().toISOString()
  };
}

module.exports = { getCongestionStatus };
