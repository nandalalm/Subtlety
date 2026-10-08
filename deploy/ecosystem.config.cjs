module.exports = {
  apps: [
    {
      name: "subtlety",
      script: "app.js",
      cwd: __dirname + "/..",
      env: { NODE_ENV: "production" },
      max_memory_restart: "450M",
    },
  ],
};
