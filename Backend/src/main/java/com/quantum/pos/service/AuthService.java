package com.quantum.pos.service;

import com.quantum.pos.dto.auth.*;
import com.quantum.pos.entity.Role;
import com.quantum.pos.entity.User;
import com.quantum.pos.entity.UserSession;
import com.quantum.pos.exception.BadRequestException;
import com.quantum.pos.exception.ResourceNotFoundException;
import com.quantum.pos.repository.RoleRepository;
import com.quantum.pos.repository.UserRepository;
import com.quantum.pos.security.JwtTokenProvider;
import com.quantum.pos.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {
    
    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final EmailService emailService;
    
    @Transactional
    public AuthResponse login(LoginRequest loginRequest) {
        Authentication authentication = authenticationManager.authenticate(
            new UsernamePasswordAuthenticationToken(
                loginRequest.getEmail(),
                loginRequest.getPassword()
            )
        );
        
        SecurityContextHolder.getContext().setAuthentication(authentication);
        UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
        
        // Update last login
        User user = userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
        
        user.setLastLogin(LocalDateTime.now());
        user.setFailedLoginAttempts(0);
        userRepository.save(user);
        
        // Generate tokens
        String token = tokenProvider.generateJwtToken(authentication);
        String refreshToken = tokenProvider.generateRefreshToken(userPrincipal);
        
        return AuthResponse.builder()
                .token(token)
                .refreshToken(refreshToken)
                .type("Bearer")
                .user(UserResponse.fromEntity(user))
                .build();
    }
    
    @Transactional
    public AuthResponse register(RegisterRequest registerRequest) {
        // Validate registration
        if (userRepository.existsByUsername(registerRequest.getUsername())) {
            throw new BadRequestException("El nombre de usuario ya está en uso");
        }
        
        if (userRepository.existsByEmail(registerRequest.getEmail())) {
            throw new BadRequestException("El correo electrónico ya está registrado");
        }
        
        if (!registerRequest.getPassword().equals(registerRequest.getConfirmPassword())) {
            throw new BadRequestException("Las contraseñas no coinciden");
        }
        
        // Get role
        Role role = roleRepository.findByName(registerRequest.getRoleName() != null ? 
                registerRequest.getRoleName() : "CASHIER")
                .orElseThrow(() -> new ResourceNotFoundException("Rol no encontrado"));
        
        // Create user
        User user = new User();
        user.setUsername(registerRequest.getUsername());
        user.setEmail(registerRequest.getEmail());
        user.setPassword(passwordEncoder.encode(registerRequest.getPassword()));
        user.setFirstName(registerRequest.getFirstName());
        user.setLastName(registerRequest.getLastName());
        user.setPhoneNumber(registerRequest.getPhoneNumber());
        user.setRole(role);
        user.setEmailVerified(false);
        user.setEmailVerificationToken(UUID.randomUUID().toString());
        user.setIsActive(true);
        
        User savedUser = userRepository.save(user);
        
        // Send verification email
        emailService.sendEmailVerification(savedUser.getEmail(), savedUser.getEmailVerificationToken());
        
        // Create authentication
        UserPrincipal userPrincipal = UserPrincipal.create(savedUser);
        String token = tokenProvider.generateTokenForUser(userPrincipal);
        String refreshToken = tokenProvider.generateRefreshToken(userPrincipal);
        
        return AuthResponse.builder()
                .token(token)
                .refreshToken(refreshToken)
                .type("Bearer")
                .user(UserResponse.fromEntity(savedUser))
                .build();
    }
    
    @Transactional
    public void requestPasswordReset(PasswordResetRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado con ese correo"));
        
        String resetToken = UUID.randomUUID().toString();
        user.setPasswordResetToken(resetToken);
        user.setPasswordResetExpires(LocalDateTime.now().plusHours(24));
        
        userRepository.save(user);
        emailService.sendPasswordReset(user.getEmail(), resetToken);
    }
    
    @Transactional
    public void resetPassword(PasswordResetConfirmRequest request) {
        User user = userRepository.findByPasswordResetToken(request.getToken())
                .orElseThrow(() -> new BadRequestException("Token de recuperación inválido"));
        
        if (user.getPasswordResetExpires().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("El token de recuperación ha expirado");
        }
        
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("Las contraseñas no coinciden");
        }
        
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setPasswordResetToken(null);
        user.setPasswordResetExpires(null);
        user.setMustChangePassword(false);
        
        userRepository.save(user);
    }
    
    @Transactional
    public void verifyEmail(String token) {
        User user = userRepository.findByEmailVerificationToken(token)
                .orElseThrow(() -> new BadRequestException("Token de verificación inválido"));
        
        user.setEmailVerified(true);
        user.setEmailVerificationToken(null);
        
        userRepository.save(user);
    }
    
    @Transactional
    public AuthResponse refreshToken(RefreshTokenRequest request) {
        String refreshToken = request.getRefreshToken();
        
        if (!tokenProvider.validateJwtToken(refreshToken) || !tokenProvider.isRefreshToken(refreshToken)) {
            throw new BadRequestException("Token de actualización inválido");
        }
        
        String username = tokenProvider.getUsernameFromJwtToken(refreshToken);
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
        
        UserPrincipal userPrincipal = UserPrincipal.create(user);
        String newToken = tokenProvider.generateTokenForUser(userPrincipal);
        String newRefreshToken = tokenProvider.generateRefreshToken(userPrincipal);
        
        return AuthResponse.builder()
                .token(newToken)
                .refreshToken(newRefreshToken)
                .type("Bearer")
                .user(UserResponse.fromEntity(user))
                .build();
    }
    
    @Transactional
    public void changePassword(ChangePasswordRequest request) {
        UserPrincipal currentUser = getCurrentUser();
        User user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
        
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("La contraseña actual es incorrecta");
        }
        
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("Las nuevas contraseñas no coinciden");
        }
        
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        user.setMustChangePassword(false);
        
        userRepository.save(user);
    }
    
    public UserResponse getCurrentUserProfile() {
        UserPrincipal currentUser = getCurrentUser();
        User user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
        
        return UserResponse.fromEntity(user);
    }
    
    @Transactional
    public UserResponse updateProfile(UpdateProfileRequest request) {
        UserPrincipal currentUser = getCurrentUser();
        User user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));
        
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setPhoneNumber(request.getPhoneNumber());
        
        if (request.getPreferences() != null) {
            user.setPreferences(request.getPreferences());
        }
        
        User updatedUser = userRepository.save(user);
        return UserResponse.fromEntity(updatedUser);
    }
    
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(UserResponse::fromEntity)
                .collect(Collectors.toList());
    }
    
    private UserPrincipal getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof UserPrincipal)) {
            throw new BadRequestException("Usuario no autenticado");
        }
        return (UserPrincipal) authentication.getPrincipal();
    }
}