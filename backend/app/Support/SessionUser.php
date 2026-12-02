<?php

namespace App\Support;

use Illuminate\Contracts\Auth\Authenticatable;
use LogicException;

/**
 * Authenticated identity rebuilt from the Redis session snapshot, so authenticated requests
 * never query the database for the current user, role, or permissions.
 */
final readonly class SessionUser implements Authenticatable
{
    /**
     * @param  list<string>  $permissions
     */
    public function __construct(
        public string $id,
        public string $name,
        public string $email,
        public string $role,
        public array $permissions,
        public string $tokenHash,
        public string $roleName = '',
    ) {}

    public function hasPermission(string $permission): bool
    {
        return in_array($permission, $this->permissions, true);
    }

    /**
     * @return array{id: string, name: string, email: string, role: string, role_name: string, permissions: list<string>}
     */
    public function toArray(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role,
            'role_name' => $this->roleName ?: $this->role,
            'permissions' => $this->permissions,
        ];
    }

    public function getAuthIdentifierName(): string
    {
        return 'id';
    }

    public function getAuthIdentifier(): string
    {
        return $this->id;
    }

    public function getAuthPasswordName(): string
    {
        return 'password';
    }

    public function getAuthPassword(): string
    {
        throw new LogicException('Session users do not carry a password.');
    }

    public function getRememberToken(): ?string
    {
        return null;
    }

    public function setRememberToken($value): void {}

    public function getRememberTokenName(): string
    {
        return '';
    }
}
