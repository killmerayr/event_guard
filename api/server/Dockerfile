FROM node:18-alpine
WORKDIR /usr/src/app
COPY package*.json ./
# Ставим все зависимости, включая nodemon (если он нужен в dev)
RUN npm install
COPY . .
EXPOSE 3000
CMD [ "npm", "start" ]