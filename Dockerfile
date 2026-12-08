FROM node:22.23.2-bookworm-slim AS frontend-build

WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm install --global npm@10.9.8 && npm ci

COPY frontend/ ./
RUN npm run build

FROM eclipse-temurin:26-jdk-noble AS backend-build

WORKDIR /app

COPY .mvn .mvn
COPY mvnw pom.xml ./

RUN chmod +x mvnw
RUN ./mvnw -B dependency:go-offline

COPY src ./src

COPY --from=frontend-build /app/frontend/dist/ ./src/main/resources/static/

RUN ./mvnw -B clean package -DskipTests

FROM eclipse-temurin:26-jre-noble

WORKDIR /app

COPY --from=backend-build /app/target/*.jar app.jar

ENV SPRING_PROFILES_ACTIVE=render

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
