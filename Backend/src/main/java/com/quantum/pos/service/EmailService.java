package com.quantum.pos.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {
    
    private final JavaMailSender mailSender;
    
    @Value("${spring.mail.username}")
    private String fromEmail;
    
    @Value("${app.name}")
    private String appName;
    
    public void sendEmailVerification(String toEmail, String token) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(toEmail);
            message.setSubject("Verificación de correo electrónico - " + appName);
            message.setText(
                "Hola,\n\n" +
                "Por favor verifica tu correo electrónico haciendo clic en el siguiente enlace:\n" +
                "http://localhost:3000/verify-email?token=" + token + "\n\n" +
                "Si no creaste una cuenta en " + appName + ", puedes ignorar este correo.\n\n" +
                "Saludos,\n" +
                "Equipo de " + appName
            );
            
            mailSender.send(message);
            log.info("Email de verificación enviado a: {}", toEmail);
        } catch (Exception e) {
            log.error("Error al enviar email de verificación a: {}", toEmail, e);
        }
    }
    
    public void sendPasswordReset(String toEmail, String token) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(toEmail);
            message.setSubject("Recuperación de contraseña - " + appName);
            message.setText(
                "Hola,\n\n" +
                "Recibimos una solicitud para restablecer tu contraseña.\n" +
                "Haz clic en el siguiente enlace para crear una nueva contraseña:\n" +
                "http://localhost:3000/reset-password?token=" + token + "\n\n" +
                "Este enlace expirará en 24 horas.\n" +
                "Si no solicitaste este restablecimiento, puedes ignorar este correo.\n\n" +
                "Saludos,\n" +
                "Equipo de " + appName
            );
            
            mailSender.send(message);
            log.info("Email de recuperación de contraseña enviado a: {}", toEmail);
        } catch (Exception e) {
            log.error("Error al enviar email de recuperación a: {}", toEmail, e);
        }
    }
    
    public void sendWelcomeEmail(String toEmail, String firstName) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(toEmail);
            message.setSubject("Bienvenido a " + appName);
            message.setText(
                "Hola " + firstName + ",\n\n" +
                "¡Bienvenido a " + appName + "!\n\n" +
                "Tu cuenta ha sido creada exitosamente. Ahora puedes acceder a todas las funcionalidades del sistema.\n\n" +
                "Si tienes alguna pregunta o necesitas ayuda, no dudes en contactarnos.\n\n" +
                "¡Gracias por unirte a nosotros!\n\n" +
                "Saludos,\n" +
                "Equipo de " + appName
            );
            
            mailSender.send(message);
            log.info("Email de bienvenida enviado a: {}", toEmail);
        } catch (Exception e) {
            log.error("Error al enviar email de bienvenida a: {}", toEmail, e);
        }
    }
}