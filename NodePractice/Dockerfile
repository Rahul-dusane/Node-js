# Get the node.js environment to run the application 
FROM node:22-alpine

# Set the working directory insite the container
WORKDIR /app

# Copy package.json file dependencies
COPY package*.json ./

# Install project dependencies
RUN npm ci --omit=dev

# Copy application source files
COPY index.js ./
COPY views ./views
COPY public ./public
COPY files ./files

# Document the application port
EXPOSE 3000

# Start the application 
CMD ["node", "index.js"]