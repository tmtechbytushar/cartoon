module.exports = {
  apps: [
    {
      name: 'cartoon-mehmedit',
      script: 'server/index.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 4000,
        PUBLIC_DOMAIN: 'cartoon.mehmedit.com',
        PUBLIC_URL: 'https://cartoon.mehmedit.com',
      },
    },
  ],
};
