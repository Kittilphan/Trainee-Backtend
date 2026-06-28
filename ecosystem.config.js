module.exports = {
  apps: [
    {
      script: "server.js",
      name: "api",
      instances: 1,
      exec_mode: "cluster",
      restart_delay: 300,
      env_production: {
        NODE_ENV: "production",
      },
      env_development: {
        NODE_ENV: "development",
      },
    },
  ],
};
