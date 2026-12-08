package csd230.lab1.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.Ordered;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
@Profile("render")
public class RenderSpaConfig implements WebMvcConfigurer {

    public static final String[] DOCUMENT_PATHS = {
        "/",
        "/inventory",
        "/login",
        "/cart",
        "/books/add",
        "/magazines",
        "/magazines/add",
        "/discmags",
        "/discmags/add",
        "/tickets",
        "/tickets/add"
    };

    public static final String[] EDIT_PATHS = {
        "/books/edit/{id}",
        "/magazines/edit/{id}",
        "/discmags/edit/{id}",
        "/tickets/edit/{id}"
    };

    public static boolean isDocumentPath(String path) {
        for (String document : DOCUMENT_PATHS) {
            if (document.equals(path)) {
                return true;
            }
        }

        return path.matches(
            "/(books|magazines|discmags|tickets)/edit/[^/]+"
        );
    }

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        registry.setOrder(Ordered.HIGHEST_PRECEDENCE);

        for (String path : DOCUMENT_PATHS) {
            registry.addViewController(path)
                    .setViewName("forward:/index.html");
        }

        for (String path : EDIT_PATHS) {
            registry.addViewController(path)
                    .setViewName("forward:/index.html");
        }
    }
}
