/**
 * PM2 Ecosystem Configuration for Production
 * Optimizes cluster mode, memory thresholds, and logging.
 */
module.exports = {
  apps: [
    {
      name: "gesture-camera-app",
      script: "serve",
      instances: "max",       // Use all CPU cores
      exec_mode: "cluster",   // Cluster mode for load balancing
      env: {
        PM2_SERVE_PATH: './dist',
        PM2_SERVE_PORT: 3000,
        PM2_SERVE_SPA: 'true',
        PM2_SERVE_HOMEPAGE: '/index.html'
      },
      env_production: {
        NODE_ENV: "production"
      },
      // Error handling and recovery
      max_memory_restart: '500M', // Auto restart if memory exceeds 500MB
      exp_backoff_restart_delay: 100,
      watch: false,
      
      // Logging
      out_file: "./logs/out.log",
      error_file: "./logs/error.log",
      merge_logs: true,
      time: true
    }
  ]
};
