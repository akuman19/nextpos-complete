package com.quantum.pos.security;

import com.quantum.pos.entity.User;
import lombok.Data;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.stream.Collectors;

@Data
public class UserPrincipal implements UserDetails {
    
    private Long id;
    private String username;
    private String email;
    private String password;
    private String firstName;
    private String lastName;
    private String role;
    private List<String> permissions;
    private boolean isActive;
    private boolean emailVerified;
    private boolean accountLocked;
    
    public static UserPrincipal create(User user) {
        UserPrincipal userPrincipal = new UserPrincipal();
        userPrincipal.setId(user.getId());
        userPrincipal.setUsername(user.getUsername());
        userPrincipal.setEmail(user.getEmail());
        userPrincipal.setPassword(user.getPassword());
        userPrincipal.setFirstName(user.getFirstName());
        userPrincipal.setLastName(user.getLastName());
        userPrincipal.setRole(user.getRole().getName());
        userPrincipal.setActive(user.getIsActive());
        userPrincipal.setEmailVerified(user.getEmailVerified());
        userPrincipal.setAccountLocked(user.getAccountLocked());
        
        // Extract permissions
        List<String> permissions = user.getRole().getPermissions().stream()
                .map(permission -> permission.getResource() + ":" + permission.getAction())
                .collect(Collectors.toList());
        userPrincipal.setPermissions(permissions);
        
        return userPrincipal;
    }
    
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        List<GrantedAuthority> authorities = permissions.stream()
                .map(SimpleGrantedAuthority::new)
                .collect(Collectors.toList());
        
        // Add role as authority with ROLE_ prefix
        authorities.add(new SimpleGrantedAuthority("ROLE_" + role));
        
        return authorities;
    }
    
    @Override
    public boolean isAccountNonExpired() {
        return true;
    }
    
    @Override
    public boolean isAccountNonLocked() {
        return !accountLocked;
    }
    
    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }
    
    @Override
    public boolean isEnabled() {
        return isActive && emailVerified;
    }
    
    public String getFullName() {
        return firstName + " " + lastName;
    }
}