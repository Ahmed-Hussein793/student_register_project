CREATE DATABASE Al_Mutanabi;
USE Al_Mutanabi;

CREATE TABLE students (
    name VARCHAR(70),
    birthday DATE,
    grade VARCHAR(30),
    telephone VARCHAR(15),
    email VARCHAR(50),
    ID VARCHAR(40) PRIMARY KEY,
    status ENUM('waiting', 'reviewed', 'rejected') DEFAULT 'waiting',
    interview DATE
);

CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(25) NOT NULL DEFAULT 'manager',
    username VARCHAR(50) NOT NULL UNIQUE,
    role ENUM('user', 'admin') DEFAULT 'user',
    password_hash TEXT NOT NULL
);

INSERT INTO users(name, username, password_hash, role)
VALUES ('Admin Name', 'Admin Username', 'Password_Hash', 'admin');

