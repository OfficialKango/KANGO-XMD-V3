module.exports = {
  apps: [
    {
      name: 'KANGO-XMD',
      script: './index.js',
      interpreter: '/usr/local/bin/node',
      cwd: '/root/KANGO-XMD',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '700M',
      exp_backoff_restart_delay: 1000,
      max_restarts: 30,
      kill_timeout: 12000,
      listen_timeout: 10000,
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};
