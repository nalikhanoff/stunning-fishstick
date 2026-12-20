FROM node:22-alpine as build
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma prisma
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine as runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY --from=build /app/dist dist

USER node
EXPOSE 3000
CMD ["npm", "run", "start:prod"]
