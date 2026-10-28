FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG REACT_APP_SUPABASE_URL=https://wbbcjiqzbzswxsmwjqlw.supabase.co
ARG REACT_APP_SUPABASE_ANON_KEY=sb_publishable_3o3Ki9jxYRhSFHnmqCLCpA_ujXnP_BQ
ENV REACT_APP_SUPABASE_URL=$REACT_APP_SUPABASE_URL
ENV REACT_APP_SUPABASE_ANON_KEY=$REACT_APP_SUPABASE_ANON_KEY
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY --from=build /app/build ./build
COPY static-server.js ./
ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080
CMD ["node", "static-server.js"]
