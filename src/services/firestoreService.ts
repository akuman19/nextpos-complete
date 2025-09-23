import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type {
  Role,
  Permission,
  FirebaseRoleDocument,
  FirebasePermissionDocument,
} from '../types/auth';
import { PERMISSIONS, ROLES } from '../types/auth';

class FirestoreService {



  // Role CRUD operations
  async createRole(roleData: Omit<Role, 'id' | 'createdAt' | 'updatedAt'>): Promise<Role> {
    try {
      const roleRef = doc(collection(db, 'roles'));
      const timestamp = serverTimestamp() as Timestamp;

      const firebaseRoleData: FirebaseRoleDocument = {
        id: roleRef.id,
        name: roleData.name,
        description: roleData.description,
        permissionIds: roleData.permissions.map(p => p.id),
        isActive: roleData.isActive,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      await setDoc(roleRef, firebaseRoleData);

      return {
        id: roleRef.id,
        name: roleData.name,
        description: roleData.description,
        permissions: roleData.permissions,
        isActive: roleData.isActive,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    } catch (error) {
      console.error('Error creating role:', error);
      throw error;
    }
  }

  async updateRole(id: string, updates: Partial<Role>): Promise<void> {
    try {
      const updateData: Partial<FirebaseRoleDocument> = {
        updatedAt: serverTimestamp() as Timestamp,
      };

      if (updates.name) updateData.name = updates.name;
      if (updates.description) updateData.description = updates.description;
      if (updates.permissions) updateData.permissionIds = updates.permissions.map(p => p.id);
      if (updates.isActive !== undefined) updateData.isActive = updates.isActive;

      await updateDoc(doc(db, 'roles', id), updateData);
    } catch (error) {
      console.error('Error updating role:', error);
      throw error;
    }
  }

  async deleteRole(id: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'roles', id));
    } catch (error) {
      console.error('Error deleting role:', error);
      throw error;
    }
  }

  async getRoleById(id: string): Promise<Role | null> {
    try {
      const roleDoc = await getDoc(doc(db, 'roles', id));
      if (!roleDoc.exists()) {
        return null;
      }

      const roleData = roleDoc.data() as FirebaseRoleDocument;
      const permissions = await this.getPermissionsByIds(roleData.permissionIds);

      return {
        id: roleData.id,
        name: roleData.name,
        description: roleData.description,
        permissions,
        isActive: roleData.isActive,
        createdAt: roleData.createdAt.toDate(),
        updatedAt: roleData.updatedAt.toDate(),
      };
    } catch (error) {
      console.error('Error getting role by ID:', error);
      return null;
    }
  }

  async getAllRoles(): Promise<Role[]> {
    try {
      const rolesSnapshot = await getDocs(
        query(collection(db, 'roles'), orderBy('name'))
      );
      const roles: Role[] = [];

      for (const doc of rolesSnapshot.docs) {
        const roleData = doc.data() as FirebaseRoleDocument;
        const permissions = await this.getPermissionsByIds(roleData.permissionIds);
        
        roles.push({
          id: roleData.id,
          name: roleData.name,
          description: roleData.description,
          permissions,
          isActive: roleData.isActive,
          createdAt: roleData.createdAt.toDate(),
          updatedAt: roleData.updatedAt.toDate(),
        });
      }

      return roles;
    } catch (error) {
      console.error('Error getting all roles:', error);
      return [];
    }
  }

  // Permission CRUD operations
  async createPermission(permissionData: Omit<Permission, 'id'>): Promise<Permission> {
    try {
      const permissionRef = doc(collection(db, 'permissions'));
      const timestamp = serverTimestamp() as Timestamp;

      const firebasePermissionData: FirebasePermissionDocument = {
        id: permissionRef.id,
        name: permissionData.name,
        description: permissionData.description,
        resource: permissionData.resource,
        action: permissionData.action,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      await setDoc(permissionRef, firebasePermissionData);

      return {
        id: permissionRef.id,
        name: permissionData.name,
        description: permissionData.description,
        resource: permissionData.resource,
        action: permissionData.action,
      };
    } catch (error) {
      console.error('Error creating permission:', error);
      throw error;
    }
  }

  async getAllPermissions(): Promise<Permission[]> {
    try {
      const permissionsSnapshot = await getDocs(
        query(collection(db, 'permissions'), orderBy('resource'), orderBy('action'))
      );

      return permissionsSnapshot.docs.map(doc => {
        const data = doc.data() as FirebasePermissionDocument;
        return {
          id: data.id,
          name: data.name,
          description: data.description,
          resource: data.resource,
          action: data.action,
        };
      });
    } catch (error) {
      console.error('Error getting all permissions:', error);
      return [];
    }
  }

  async getPermissionsByIds(permissionIds: string[]): Promise<Permission[]> {
    try {
      const permissions: Permission[] = [];
      
      for (const id of permissionIds) {
        const permissionDoc = await getDoc(doc(db, 'permissions', id));
        if (permissionDoc.exists()) {
          const data = permissionDoc.data() as FirebasePermissionDocument;
          permissions.push({
            id: data.id,
            name: data.name,
            description: data.description,
            resource: data.resource,
            action: data.action,
          });
        }
      }

      return permissions;
    } catch (error) {
      console.error('Error getting permissions by IDs:', error);
      return [];
    }
  }

  // Utility methods
  async checkCollectionExists(collectionName: string): Promise<boolean> {
    try {
      const snapshot = await getDocs(query(collection(db, collectionName), limit(1)));
      return !snapshot.empty;
    } catch (error) {
      console.error(`Error checking collection ${collectionName}:`, error);
      return false;
    }
  }

  async getCollectionSize(collectionName: string): Promise<number> {
    try {
      const snapshot = await getDocs(collection(db, collectionName));
      return snapshot.size;
    } catch (error) {
      console.error(`Error getting collection size for ${collectionName}:`, error);
      return 0;
    }
  }
}

export const firestoreService = new FirestoreService();
export default firestoreService;