package com.skillbarter.repository;

import com.skillbarter.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByAccountCodeIgnoreCase(String accountCode);
    List<User> findByRole(User.Role role);
    boolean existsByEmailIgnoreCase(String email);
}
