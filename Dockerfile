# One image that serves both the React UI and the Spring Boot API.

# 1) Build the React app
FROM node:22-alpine AS web
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2) Build the Spring Boot jar (bundles the React build as static files)
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml ./
COPY frontend/pom.xml frontend/pom.xml
COPY backend/pom.xml backend/pom.xml
COPY backend/src backend/src
COPY --from=web /app/frontend/dist frontend/dist
# exec.skip: the frontend was already built in stage 1
RUN mvn -B -q -pl backend -am package -DskipTests -Dexec.skip=true

# 3) Small runtime image
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=build /app/backend/target/triptales-backend-*.jar app.jar
USER app
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -Xss512k"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
