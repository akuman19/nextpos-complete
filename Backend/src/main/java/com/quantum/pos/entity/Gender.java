package com.quantum.pos.entity;

/**
 * Enumeración para representar el género de un cliente
 */
public enum Gender {
    MALE("Masculino"),
    FEMALE("Femenino"),
    OTHER("Otro"),
    NOT_SPECIFIED("No especificado");

    private final String displayName;

    Gender(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }

    @Override
    public String toString() {
        return displayName;
    }
}