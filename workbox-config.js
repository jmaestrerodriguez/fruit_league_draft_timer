module.exports = {
  globDirectory: './',
  globPatterns: [
    '**/*.{html,css,js,png,ico,json}'
  ],
  swDest: 'service-worker.js',
  
  // ... other configs
  importScripts: [
    'custom-service-worker.js'
  ]
};