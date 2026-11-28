package com.noir.research;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@SpringBootApplication
//@EnableJpaAuditing
public class AiResearchApplication {

	public static void main(String[] args) {
		SpringApplication.run(AiResearchApplication.class, args);
	}

}
