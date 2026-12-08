package csd230.lab1;

import csd230.lab1.config.RenderSpaConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:hostingtest;DB_CLOSE_DELAY=-1",
    "spring.datasource.driver-class-name=org.h2.Driver",
    "spring.datasource.username=sa",
    "spring.datasource.password=",
    "app.jwt.secret=cHVibGljLXRlc3Qtb25seXB1YmxpYy10ZXN0LW9ubHlwdWJsaWMtdGVzdC1vbmx5"
})
@ActiveProfiles("render")
@AutoConfigureMockMvc
class RenderHostingTests {

    @Autowired
    MockMvc mvc;

    @Test
    void documentRoutes() throws Exception {
        for (String path : RenderSpaConfig.DOCUMENT_PATHS) {
            mvc.perform(get(path))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/index.html"));

            mvc.perform(head(path))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/index.html"));
        }
    }

    @Test
    void editRoutes() throws Exception {
        for (String path : RenderSpaConfig.EDIT_PATHS) {
            String url = path.replace("{id}", "1");

            mvc.perform(get(url))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/index.html"));

            mvc.perform(head(url))
                .andExpect(status().isOk())
                .andExpect(forwardedUrl("/index.html"));
        }
    }

    @Test
    void reauthenticationRoute() throws Exception {
        mvc.perform(get("/login").param("reauth", "true"))
            .andExpect(status().isOk())
            .andExpect(forwardedUrl("/index.html"));
    }

    @Test
    void mvcProtection() throws Exception {
        mvc.perform(get("/books").accept("text/html"))
            .andExpect(status().is3xxRedirection());
    }

    @Test
    void anonymousApiProtection() throws Exception {
        mvc.perform(get("/api/rest/books"))
            .andExpect(status().isUnauthorized());

        mvc.perform(get("/api/rest/discmags"))
            .andExpect(status().isUnauthorized());

        mvc.perform(post("/api/rest/discmags"))
            .andExpect(status().isUnauthorized());

        mvc.perform(put("/api/rest/discmags/1"))
            .andExpect(status().isUnauthorized());

        mvc.perform(delete("/api/rest/discmags/1"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void userCannotModifyInventory() throws Exception {
        mvc.perform(put("/api/rest/discmags/1")
                .with(user("user").roles("USER")))
            .andExpect(status().isForbidden());
    }

    @Test
    void userCanReadInventory() throws Exception {
        mvc.perform(get("/api/rest/books")
                .with(user("user").roles("USER")))
            .andExpect(status().isOk())
            .andExpect(content().contentTypeCompatibleWith("application/json"));
    }

    @Test
    void missingAssets() throws Exception {
        mvc.perform(get("/assets/missing.js"))
            .andExpect(status().isNotFound());
    }

    @Test
    void unknownApi() throws Exception {
        mvc.perform(get("/api/rest/missing")
                .with(user("user").roles("USER")))
            .andExpect(status().isNotFound());
    }

    @Test
    void h2ConsoleBlocked() throws Exception {
        mvc.perform(get("/h2-console")
                .with(user("admin").roles("ADMIN")))
            .andExpect(status().isForbidden());
    }

    @Test
    void csrfProtection() throws Exception {
        mvc.perform(post("/inventory"))
            .andExpect(status().isForbidden());
    }
}
