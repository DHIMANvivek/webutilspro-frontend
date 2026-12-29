// Secrets people really use: values from documentation and starter projects, common passwords, and their usual variations.
import { base64ToBytes } from './base64';

const FROM_DOCS = [
    'your-256-bit-secret', 'your-384-bit-secret', 'your-512-bit-secret', 'a-string-secret-at-least-256-bits-long', 'shhhhh', 'shhhhhared-secret', 'keyboard cat',
    'your-secret-key', 'your_secret_key', 'your-secret', 'your_secret', 'your_jwt_secret', 'your-jwt-secret', 'your_jwt_secret_key', 'your-jwt-secret-key', 'your-super-secret-key',
    'your-super-secret-jwt-key', 'your_super_secret_key', 'my-secret', 'my_secret', 'my-secret-key', 'my_secret_key', 'mysecretkey', 'mysecret', 'mysupersecretkey', 'mysupersecret',
    'my-32-character-ultra-secure-and-ultra-long-secret', 'secret-key', 'secret_key', 'secretkey', 'secretKey', 'super-secret', 'super_secret', 'supersecret', 'supersecretkey',
    'super-secret-key', 'super_secret_key', 'topsecret', 'top-secret', 'top_secret', 'verysecret', 'very-secret', 'verysecretkey', 'jwt_secret', 'jwt-secret', 'jwtsecret', 'jwtSecret',
    'JWT_SECRET', 'JWT_SECRET_KEY', 'jwt_secret_key', 'jwt-secret-key', 'jwtsecretkey', 'jwt', 'jwt_key', 'jwtkey', 'json web token', 'jsonwebtoken', 'app_secret', 'app-secret', 'appsecret',
    'APP_SECRET', 'SECRET_KEY', 'SECRET', 'TOKEN_SECRET', 'token_secret', 'token-secret', 'tokensecret', 'access_token_secret', 'refresh_token_secret', 'access-token-secret',
    'ACCESS_TOKEN_SECRET', 'REFRESH_TOKEN_SECRET', 'client_secret', 'client-secret', 'clientsecret', 'api_secret', 'api-secret', 'apisecret', 'api_key', 'api-key', 'apikey',
    'signing_key', 'signing-key', 'signingkey', 'private_key', 'private-key', 'privatekey', 'public_key', 'encryption_key', 'auth_secret', 'auth-secret', 'authsecret', 'nextauth_secret',
    'NEXTAUTH_SECRET', 'session_secret', 'session-secret', 'sessionsecret', 'cookie_secret', 'django-insecure', 'change_me', 'change-me', 'changeme', 'changeit', 'change_this',
    'change-this-secret', 'changethis', 'replace_me', 'replace-me', 'please-change-me', 'some-secret', 'somesecret', 'some_secret_key', 'somesecretkey', 'random-secret', 'randomsecret',
    'thisismysecret', 'thisisasecret', 'thisisasecretkey', 'this-is-a-secret', 'this is a secret', 'this_is_my_secret', 'thisisasamplesecret', 'dont-tell-anyone', 'donttellanyone',
    'test-secret', 'test_secret', 'testsecret', 'testkey', 'test-key', 'dev-secret', 'dev_secret', 'devsecret', 'local-secret', 'example-secret', 'example_key', 'examplekey',
    'default-secret', 'defaultsecret', 'default_secret', 'hello world', 'helloworld', 'hello-world', 'foobar', 'foo', 'bar', 'baz', 'foobarbaz', 'lorem', 'lorem ipsum', 'abc', 'xyz',
    'node', 'nodejs', 'express', 'nestjs', 'react', 'angular', 'laravel', 'spring', 'springboot', 'django', 'flask', 'rails', 'golang', 'java', 'python', 'mongodb', 'mongo', 'mysql',
    'postgres', 'redis', 'docker', 'kubernetes', 'aws', 'azure', 'firebase', 'supabase', 'graphql', 'backend', 'frontend', 'server', 'client', 'service', 'website', 'myapp', 'my-app',
    'my_app', 'todo', 'todoapp', 'todo-app', 'blog', 'shop', 'ecommerce', 'chat', 'chatapp', 'social', 'project', 'mern', 'mernstack', 'fullstack', 'bootcamp', 'tutorial', 'course',
];

// Copied word for word out of the documentation of JWT libraries, or out of tutorials. Each of them is in dozens to thousands of public projects.
const COPIED = [
    '404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970', '5367566B59703373367639792F423F4528482B4D6251655468576D5A71347437',
    '09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7', '3cfa76ef14937c1c0ea519f8fc057a80fcd04a7420f8e8bcd0a7567c272e007b',
    'cc7e0d44fd473002f1c42167459001140ec6389b7353f8088f4d9a95f2f596f2', 'hiG8DlOKvtih6AxlZn5XKImZ06yu8I3mkOzaJrEuW8yAv8Jnkw330uMt8AEqQ5LB',
    'your-secret-key-change-in-production', 'your-secret-key-change-this-in-production', 'your-secret-key-change-this', 'your-super-secret-jwt-key-change-in-production',
    'your-super-secret-jwt-key-change-this-in-production', 'your-super-secret-key-change-in-production', 'your-super-secret-key-change-this-in-production',
    'your-jwt-secret-key-change-in-production', 'your-jwt-secret-change-in-production', 'your-super-secret-jwt-token-with-at-least-32-characters-long',
    'super-secret-jwt-token-with-at-least-32-characters-long', 'example_key_of_sufficient_length', 'my$ecretK3y-at-least-32-bytes-long', 'my$ecretK3y', 'AllYourBase',
    'shhhhhhared-secret', 'shared-secret', 'hello world !', 'fastify', 'some_shared_secret', 'bezKoderSecretKey', 'bezkoder-secret-key',
    '======================BezKoder=Spring===========================', 'javainuse', 'SecretKeyToGenJWTs', 'JWTSuperSecretKey', 'This is my custom Secret key for authentication',
    'DO NOT USE THIS VALUE. INSTEAD, CREATE A COMPLEX SECRET AND KEEP IT SAFE OUTSIDE OF THE SOURCE CODE.',
];

const COMMON = [
    'secret', 'password', 'passwd', 'pass', 'passw0rd', 'p@ssw0rd', 'p@ssword', 's3cr3t', 's3cret', 'secr3t', '123456', '1234567', '12345678', '123456789', '1234567890', '12345', '1234',
    '123123', '111111', '000000', '654321', '987654321', '0123456789', 'qwerty', 'qwertyuiop', 'qwerty123', 'asdf', 'asdfgh', 'asdfghjkl', 'zxcvbn', 'zxcvbnm', '1q2w3e4r', '1qaz2wsx',
    'abc123', 'abcd1234', 'abcdef', 'abcdefg', 'abcdefgh', 'abcdefghijklmnopqrstuvwxyz', 'letmein', 'welcome', 'iloveyou', 'monkey', 'dragon', 'football', 'baseball', 'sunshine',
    'princess', 'master', 'shadow', 'superman', 'batman', 'pokemon', 'naruto', 'trustno1', 'whatever', 'freedom', 'computer', 'internet', 'google', 'facebook', 'github', 'microsoft',
    'apple', 'samsung', 'admin', 'administrator', 'root', 'user', 'username', 'guest', 'login', 'demo', 'test', 'testing', 'tester', 'temp', 'tmp', 'sample', 'example', 'default',
    'dev', 'develop', 'development', 'stage', 'staging', 'prod', 'production', 'local', 'localhost', 'token', 'accesstoken', 'access_token', 'refresh_token', 'refreshtoken', 'auth',
    'authentication', 'authorization', 'key', 'private', 'public', 'secure', 'security', 'session', 'cookie', 'crypto', 'hash', 'salt', 'signature', 'hello', 'world', 'hi', 'null',
    'undefined', 'none', 'empty', 'string', 'random', 'unknown', 'anything', 'something', 'nothing', 'magic', 'love', 'god', 'money', 'coffee', 'pizza', 'chocolate', 'banana', 'cat',
    'dog', 'tiger', 'lion', 'eagle', 'phoenix', 'matrix', 'ninja', 'hacker', 'h4ck3r', 'king', 'queen', 'star', 'starwars', 'liverpool', 'arsenal', 'chelsea', 'barcelona', 'cricket',
    'summer', 'winter', 'spring', 'autumn', 'monday', 'friday', 'january', 'december', 'michael', 'jennifer', 'jordan', 'daniel', 'jessica', 'thomas', 'charlie', 'ashley', 'andrew',
];

const ENDINGS = ['', '1', '12', '123', '1234', '12345', '123456', '!', '!!', '@', '@123', '#', '01', '007', '2020', '2021', '2022', '2023', '2024', '2025', '2026', 'key', '_key', '-key', 'secret', '_secret', '-secret'];

/** Every secret the tool tries, without repeats. The empty secret comes first: some libraries accept it. */
export function weakSecrets(): string[] {
    const list = new Set(['', ...FROM_DOCS, ...COPIED, ...COMMON]);
    for (const word of COMMON) {
        const title = word[0].toUpperCase() + word.slice(1);
        for (const ending of ENDINGS) {
            list.add(word + ending);
            list.add(title + ending);
            if (ending.length < 4) list.add(word.toUpperCase() + ending);
        }
    }
    for (const word of FROM_DOCS) for (const ending of ['1', '123', '1234', '!', '2024', '2025', '2026']) list.add(word + ending);
    return Array.from(list);
}

/** Many programs expect a long secret in Base64 and sign with the decoded bytes, so words that could be Base64 are tried both ways. */
export const keysFor = (word: string): (string | Uint8Array<ArrayBuffer>)[] => (/^[\w+/-]{32,}={0,2}$/.test(word) && word.replace(/=+$/, '').length % 4 !== 1 ? [word, base64ToBytes(word)] : [word]);
