package com.quantum.pos.service;

import com.quantum.pos.entity.Permission;
import com.quantum.pos.entity.Role;
import com.quantum.pos.entity.User;
import com.quantum.pos.repository.PermissionRepository;
import com.quantum.pos.repository.RoleRepository;
import com.quantum.pos.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j
public class DataInitializationService implements CommandLineRunner {
    
    private final PermissionRepository permissionRepository;
    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    
    @Value("${app.admin.email}")
    private String adminEmail;
    
    @Value("${app.admin.password}")
    private String adminPassword;
    
    @Value("${app.admin.first-name}")
    private String adminFirstName;
    
    @Value("${app.admin.last-name}")
    private String adminLastName;
    
    @Override
    @Transactional
    public void run(String... args) {
        log.info("Inicializando datos del sistema...");
        
        createPermissions();
        createRoles();
        createDefaultAdmin();
        
        log.info("Inicialización de datos completada");
    }
    
    private void createPermissions() {
        List<PermissionData> permissionsData = Arrays.asList(
            // Products permissions
            new PermissionData("products:read", "Ver productos", "products", "read"),
            new PermissionData("products:create", "Crear productos", "products", "create"),
            new PermissionData("products:update", "Actualizar productos", "products", "update"),
            new PermissionData("products:delete", "Eliminar productos", "products", "delete"),
            new PermissionData("products:manage", "Gestionar productos", "products", "manage"),
            
            // Sales permissions
            new PermissionData("sales:read", "Ver ventas", "sales", "read"),
            new PermissionData("sales:create", "Crear ventas", "sales", "create"),
            new PermissionData("sales:update", "Actualizar ventas", "sales", "update"),
            new PermissionData("sales:delete", "Cancelar ventas", "sales", "delete"),
            new PermissionData("sales:manage", "Gestionar ventas", "sales", "manage"),
            
            // Inventory permissions
            new PermissionData("inventory:read", "Ver inventario", "inventory", "read"),
            new PermissionData("inventory:update", "Actualizar inventario", "inventory", "update"),
            new PermissionData("inventory:manage", "Gestionar inventario", "inventory", "manage"),
            
            // Customers permissions
            new PermissionData("customers:read", "Ver clientes", "customers", "read"),
            new PermissionData("customers:create", "Crear clientes", "customers", "create"),
            new PermissionData("customers:update", "Actualizar clientes", "customers", "update"),
            new PermissionData("customers:delete", "Eliminar clientes", "customers", "delete"),
            new PermissionData("customers:manage", "Gestionar clientes", "customers", "manage"),
            
            // Reports permissions
            new PermissionData("reports:read", "Ver reportes", "reports", "read"),
            new PermissionData("reports:export", "Exportar reportes", "reports", "export"),
            new PermissionData("reports:manage", "Gestionar reportes", "reports", "manage"),
            
            // Users permissions
            new PermissionData("users:read", "Ver usuarios", "users", "read"),
            new PermissionData("users:create", "Crear usuarios", "users", "create"),
            new PermissionData("users:update", "Actualizar usuarios", "users", "update"),
            new PermissionData("users:delete", "Eliminar usuarios", "users", "delete"),
            new PermissionData("users:manage", "Gestionar usuarios", "users", "manage"),
            
            // Configuration permissions
            new PermissionData("config:read", "Ver configuración", "config", "read"),
            new PermissionData("config:update", "Actualizar configuración", "config", "update"),
            new PermissionData("config:manage", "Gestionar configuración", "config", "manage"),
            
            // System permissions
            new PermissionData("system:admin", "Administrador del sistema", "system", "admin"),
            new PermissionData("audit:read", "Ver auditoría", "audit", "read")
        );
        
        for (PermissionData permissionData : permissionsData) {
            if (!permissionRepository.existsByName(permissionData.name)) {
                Permission permission = new Permission();
                permission.setName(permissionData.name);
                permission.setDescription(permissionData.description);
                permission.setResource(permissionData.resource);
                permission.setAction(permissionData.action);
                permission.setIsActive(true);
                
                permissionRepository.save(permission);
                log.debug("Permiso creado: {}", permissionData.name);
            }
        }
    }
    
    private void createRoles() {
        // Super Admin Role
        if (!roleRepository.existsByName("SUPER_ADMIN")) {
            Role superAdmin = new Role();
            superAdmin.setName("SUPER_ADMIN");
            superAdmin.setDescription("Super Administrador con acceso completo");
            superAdmin.setPermissions(new HashSet<>(permissionRepository.findAll()));
            superAdmin.setIsActive(true);
            roleRepository.save(superAdmin);
            log.info("Rol SUPER_ADMIN creado");
        }
        
        // Admin Role
        if (!roleRepository.existsByName("ADMIN")) {
            Role admin = new Role();
            admin.setName("ADMIN");
            admin.setDescription("Administrador del sistema");
            
            Set<Permission> adminPermissions = new HashSet<>();
            adminPermissions.addAll(getPermissionsByResource("products"));
            adminPermissions.addAll(getPermissionsByResource("sales"));
            adminPermissions.addAll(getPermissionsByResource("inventory"));
            adminPermissions.addAll(getPermissionsByResource("customers"));
            adminPermissions.addAll(getPermissionsByResource("reports"));
            adminPermissions.addAll(getPermissionsByResource("users"));
            adminPermissions.addAll(getPermissionsByResource("config"));
            adminPermissions.addAll(getPermissionsByResource("audit"));
            
            admin.setPermissions(adminPermissions);
            admin.setIsActive(true);
            roleRepository.save(admin);
            log.info("Rol ADMIN creado");
        }
        
        // Manager Role
        if (!roleRepository.existsByName("MANAGER")) {
            Role manager = new Role();
            manager.setName("MANAGER");
            manager.setDescription("Gerente del negocio");
            
            Set<Permission> managerPermissions = new HashSet<>();
            managerPermissions.addAll(getPermissionsByResource("products"));
            managerPermissions.addAll(getPermissionsByResource("sales"));
            managerPermissions.addAll(getPermissionsByResource("inventory"));
            managerPermissions.addAll(getPermissionsByResource("customers"));
            managerPermissions.addAll(getPermissionsByResource("reports"));
            managerPermissions.add(permissionRepository.findByName("users:read").orElse(null));
            managerPermissions.add(permissionRepository.findByName("config:read").orElse(null));
            
            manager.setPermissions(managerPermissions);
            manager.setIsActive(true);
            roleRepository.save(manager);
            log.info("Rol MANAGER creado");
        }
        
        // Cashier Role
        if (!roleRepository.existsByName("CASHIER")) {
            Role cashier = new Role();
            cashier.setName("CASHIER");
            cashier.setDescription("Cajero del punto de venta");
            
            Set<Permission> cashierPermissions = new HashSet<>();
            cashierPermissions.add(permissionRepository.findByName("products:read").orElse(null));
            cashierPermissions.add(permissionRepository.findByName("sales:read").orElse(null));
            cashierPermissions.add(permissionRepository.findByName("sales:create").orElse(null));
            cashierPermissions.add(permissionRepository.findByName("customers:read").orElse(null));
            cashierPermissions.add(permissionRepository.findByName("customers:create").orElse(null));
            cashierPermissions.add(permissionRepository.findByName("customers:update").orElse(null));
            cashierPermissions.add(permissionRepository.findByName("inventory:read").orElse(null));
            
            cashier.setPermissions(cashierPermissions);
            cashier.setIsActive(true);
            roleRepository.save(cashier);
            log.info("Rol CASHIER creado");
        }
        
        // Inventory Clerk Role
        if (!roleRepository.existsByName("INVENTORY_CLERK")) {
            Role inventoryClerk = new Role();
            inventoryClerk.setName("INVENTORY_CLERK");
            inventoryClerk.setDescription("Encargado de inventario");
            
            Set<Permission> inventoryPermissions = new HashSet<>();
            inventoryPermissions.add(permissionRepository.findByName("products:read").orElse(null));
            inventoryPermissions.add(permissionRepository.findByName("products:create").orElse(null));
            inventoryPermissions.add(permissionRepository.findByName("products:update").orElse(null));
            inventoryPermissions.addAll(getPermissionsByResource("inventory"));
            inventoryPermissions.add(permissionRepository.findByName("reports:read").orElse(null));
            
            inventoryClerk.setPermissions(inventoryPermissions);
            inventoryClerk.setIsActive(true);
            roleRepository.save(inventoryClerk);
            log.info("Rol INVENTORY_CLERK creado");
        }
        
        // Viewer Role
        if (!roleRepository.existsByName("VIEWER")) {
            Role viewer = new Role();
            viewer.setName("VIEWER");
            viewer.setDescription("Solo lectura");
            
            Set<Permission> viewerPermissions = new HashSet<>();
            viewerPermissions.add(permissionRepository.findByName("products:read").orElse(null));
            viewerPermissions.add(permissionRepository.findByName("sales:read").orElse(null));
            viewerPermissions.add(permissionRepository.findByName("customers:read").orElse(null));
            viewerPermissions.add(permissionRepository.findByName("inventory:read").orElse(null));
            viewerPermissions.add(permissionRepository.findByName("reports:read").orElse(null));
            
            viewer.setPermissions(viewerPermissions);
            viewer.setIsActive(true);
            roleRepository.save(viewer);
            log.info("Rol VIEWER creado");
        }
    }
    
    private void createDefaultAdmin() {
        if (!userRepository.existsByEmail(adminEmail)) {
            Role superAdminRole = roleRepository.findByName("SUPER_ADMIN")
                    .orElseThrow(() -> new RuntimeException("Rol SUPER_ADMIN no encontrado"));
            
            User admin = new User();
            admin.setUsername("admin");
            admin.setEmail(adminEmail);
            admin.setPassword(passwordEncoder.encode(adminPassword));
            admin.setFirstName(adminFirstName);
            admin.setLastName(adminLastName);
            admin.setRole(superAdminRole);
            admin.setEmailVerified(true);
            admin.setIsActive(true);
            
            userRepository.save(admin);
            log.info("Usuario administrador por defecto creado: {}", adminEmail);
        }
    }
    
    private List<Permission> getPermissionsByResource(String resource) {
        return permissionRepository.findAll().stream()
                .filter(permission -> permission.getResource().equals(resource))
                .toList();
    }
    
    private static class PermissionData {
        public final String name;
        public final String description;
        public final String resource;
        public final String action;
        
        public PermissionData(String name, String description, String resource, String action) {
            this.name = name;
            this.description = description;
            this.resource = resource;
            this.action = action;
        }
    }
}