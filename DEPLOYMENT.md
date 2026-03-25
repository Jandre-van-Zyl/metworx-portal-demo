# Deployment Guide

This guide covers deploying the Metworx Portal to production environments.

## Pre-Production Checklist

### Security
- [ ] Change all default credentials
- [ ] Generate secure JWT_SECRET (at least 32 random characters)
- [ ] Set NODE_ENV=production
- [ ] Update CORS_ORIGIN to production domain only
- [ ] Enable HTTPS (enforce in middleware if needed)
- [ ] Review and update authentication/authorization rules
- [ ] Audit all user input validation
- [ ] Check for hardcoded credentials in code

### Configuration
- [ ] Set up production MongoDB instance (Atlas, self-hosted, or managed service)
- [ ] Configure backup and recovery procedures
- [ ] Set up logging and monitoring
- [ ] Configure file upload storage (cloud storage recommended)
- [ ] Update ADMIN_EMAIL and set secure ADMIN_PASSWORD

### Code
- [ ] Run `npm run build` successfully
- [ ] All tests pass (if available)
- [ ] No console errors or warnings in production build
- [ ] TypeScript type checking passes
- [ ] Review environment variables documented

## Production Environment Variables

### Server (.env)

```env
PORT=5001
NODE_ENV=production

# MongoDB (REPLACE with your actual connection string; do NOT commit credentials)
# Examples:
# Local: mongodb://localhost:27017/metworxDB
# Atlas: mongodb+srv://username:password@cluster.mongodb.net/metworxDB?retryWrites=true&w=majority
MONGO_URI=your_mongodb_connection_string_here

# Security (REPLACE with generated secrets)
JWT_SECRET=your_very_long_random_secret_string_here
JWT_EXPIRES=7d
CORS_ORIGIN=https://yourdomain.com

# Uploads (consider using S3, Azure Blob, or CDN)
UPLOAD_DIR=public/uploads

# Admin
ADMIN_EMAIL=admin@yourdomain.com
ADMIN_PASSWORD=secure-password-minimum-8-chars
```

### Frontend (.env)

```env
VITE_API_URL=https://api.yourdomain.com/api
VITE_DEMO=false
```

## Deployment Strategies

### Option 1: Traditional Server (VPS/Dedicated)

1. **Install dependencies on server**:
   ```bash
   cd /var/www/metworx-portal
   npm run install:all
   ```

2. **Build the frontend**:
   ```bash
   npm --prefix frontend run build
   ```

3. **Serve frontend with Express static middleware**:
   ```bash
   # app.js should include:
   app.use(express.static(path.join(__dirname, '../frontend/dist')));
   ```

4. **Run with process manager** (e.g., PM2):
   ```bash
   npm install -g pm2
   pm2 start server/index.js --name "metworx-api"
   pm2 save
   pm2 startup
   ```

5. **Set up reverse proxy** (nginx):
   ```nginx
   server {
     listen 80;
     server_name yourdomain.com;
     
     location / {
       proxy_pass http://localhost:5001;
       proxy_http_version 1.1;
       proxy_set_header Upgrade $http_upgrade;
       proxy_set_header Connection 'upgrade';
       proxy_set_header Host $host;
       proxy_cache_bypass $http_upgrade;
     }
   }
   ```

6. **Enable HTTPS** with Let's Encrypt:
   ```bash
   sudo apt-get install certbot nginx
   sudo certbot --nginx -d yourdomain.com
   ```

### Option 2: Docker Deployment

1. **Create Dockerfile** (if not present):
   ```dockerfile
   FROM node:20-alpine
   
   WORKDIR /app
   
   # Copy and install dependencies
   COPY package*.json ./
   COPY server/package*.json ./server/
   COPY frontend/package*.json ./frontend/
   RUN npm install
   RUN npm --prefix server install
   RUN npm --prefix frontend install
   
   # Build frontend
   RUN npm --prefix frontend run build
   
   # Copy source
   COPY . .
   
   EXPOSE 5001
   
   ENV NODE_ENV=production
   CMD ["npm", "run", "server"]
   ```

2. **Build and run**:
   ```bash
   docker build -t metworx-portal .
   docker run -p 5001:5001 \
     --env-file .env.production \
     -v uploads:/app/server/public/uploads \
     metworx-portal
   ```

### Option 3: Cloud Platforms

#### Heroku
```bash
heroku login
heroku create metworx-portal
heroku addons:create mongolab:sandbox
heroku config:set JWT_SECRET="your-secret"
git push heroku main
```

#### AWS / GCP / Azure
- Use managed databases (RDS, Cloud SQL, Atlas)
- Deploy backend to App Engine, EC2, or App Service
- Deploy frontend to S3/CloudFront, Cloud CDN, or Blob Storage
- Use managed file storage (S3, Cloud Storage, Blob)

## Post-Deployment

### Monitoring
- Set up application logging (Winston, Morgan, Datadog, CloudWatch)
- Monitor database performance
- Track uptime and response times
- Set up alerts for errors and anomalies

### Backups
- Enable automated MongoDB backups
- Test restore procedures quarterly
- Keep backups in geographically separate locations
- Document backup and recovery procedures

### Maintenance
- Keep dependencies updated (security patches)
- Monitor logs for suspicious activity
- Regular security audits
- Performance optimization as needed

### Scaling
- Monitor resource usage
- Consider caching (Redis) for frequently accessed data
- Use CDN for static assets
- Load balancing if traffic increases

## Troubleshooting

### Connection Issues
```bash
# Check MongoDB connection
mongosh --connectionString "your-mongo-uri"

# Verify API health
curl https://yourdomain.com/api/health
```

### Performance
- Enable gzip compression
- Minimize bundle size (check with `npx webpack-bundle-analyzer`)
- Use database indexes wisely
- Consider pagination for large datasets

### SSL Certificate Issues
```bash
# Renew Let's Encrypt certificate
sudo certbot renew

# Check certificate expiration
curl -I https://yourdomain.com
```

---

## Support

For deployment issues:
1. Check application logs
2. Review this guide's troubleshooting section
3. Open a GitHub issue with error details
4. Include environment info and error logs (without sensitive data)
