-- ============================================================================
-- DADOS INICIAIS DE TESTE (SEED) PARA O CONTROLE DE PONTO
-- BANCO DE DADOS: PostgreSQL (Supabase)
-- ARQUIVO: seeds_teste.sql
-- ============================================================================

-- 1. Inserir Usuários (Senhas com hash padrão Bcrypt para teste: '123456')
-- Hash gerado de teste: $2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
INSERT INTO usuario (email, nome, senha, ativo) VALUES
('empresa.admin@techponto.com', 'Administrador TechPonto', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', true),
('gestor.rh@techponto.com', 'Carlos Eduardo Gestor', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', true),
('joao.silva@techponto.com', 'João da Silva Funcionário', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', true),
('maria.santos@techponto.com', 'Maria dos Santos Funcionária', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', true)
ON CONFLICT (email) DO NOTHING;

-- 2. Inserir Empresa (Exemplo: Sede em Caxias do Sul / UCS ou centro de SP com raio de 100m)
INSERT INTO empresa (nome, cnpj, local_trabalho, latitude, longitude, raio_permitido) VALUES
('TechPonto Soluções LTDA', '12345678000199', 'Av. Central, 1000 - Centro Empresarial', -29.16781200, -51.17941200, 150)
ON CONFLICT (cnpj) DO NOTHING;

-- 3. Vincular Gestor à Empresa
INSERT INTO gestor (id_usuario, id_empresa, departamento)
SELECT u.id_usuario, e.id_empresa, 'Recursos Humanos'
FROM usuario u, empresa e
WHERE u.email = 'gestor.rh@techponto.com' AND e.cnpj = '12345678000199'
ON CONFLICT (id_usuario) DO NOTHING;

-- 4. Vincular Funcionários à Empresa
INSERT INTO funcionario (id_usuario, id_empresa, cargo, carga_horaria_diaria, data_admissao)
SELECT u.id_usuario, e.id_empresa, 'Desenvolvedor Full Stack Júnior', 480, '2026-02-01'
FROM usuario u, empresa e
WHERE u.email = 'joao.silva@techponto.com' AND e.cnpj = '12345678000199'
ON CONFLICT (id_usuario) DO NOTHING;

INSERT INTO funcionario (id_usuario, id_empresa, cargo, carga_horaria_diaria, data_admissao)
SELECT u.id_usuario, e.id_empresa, 'Analista de Suporte', 480, '2026-03-15'
FROM usuario u, empresa e
WHERE u.email = 'maria.santos@techponto.com' AND e.cnpj = '12345678000199'
ON CONFLICT (id_usuario) DO NOTHING;

-- 5. Inserir Banco de Horas Inicial do Mês Corrente (2026-10-01)
INSERT INTO banco_horas (id_funcionario, mes_referencia, minutos_trabalhados, minutos_extras, minutos_devidos, saldo_minutos, fechado)
SELECT f.id_funcionario, '2026-10-01'::DATE, 960, 60, 0, 60, false
FROM funcionario f
JOIN usuario u ON u.id_usuario = f.id_usuario
WHERE u.email = 'joao.silva@techponto.com'
ON CONFLICT (id_funcionario, mes_referencia) DO NOTHING;

-- 6. Inserir Cadastro de Biometria Facial de Referência (Seed de Teste)
-- Exemplo com array JSON com vetor facial simulado (128 floats de características)
INSERT INTO biometria_facial (id_funcionario, foto_referencia_url, face_descriptor, modelo_ia)
SELECT 
    f.id_funcionario,
    'https://ggpdniqlhxqevxhcrmzj.supabase.co/storage/v1/object/public/biometria/joao_silva_ref.jpg',
    '[-0.0821, 0.1245, 0.0432, -0.1982, 0.0541, 0.0123, -0.0654, 0.0872, -0.0341, 0.1102, 0.0451, -0.0982, 0.0123, 0.0456, -0.0789, 0.0321]'::jsonb,
    'face-api.js'
FROM funcionario f
JOIN usuario u ON u.id_usuario = f.id_usuario
WHERE u.email = 'joao.silva@techponto.com'
ON CONFLICT (id_funcionario) DO NOTHING;

INSERT INTO biometria_facial (id_funcionario, foto_referencia_url, face_descriptor, modelo_ia)
SELECT 
    f.id_funcionario,
    'https://ggpdniqlhxqevxhcrmzj.supabase.co/storage/v1/object/public/biometria/maria_santos_ref.jpg',
    '[-0.0312, 0.0987, -0.0451, 0.1542, -0.0128, 0.0874, 0.0214, -0.0541, 0.0891, -0.0234, 0.0765, -0.0129, 0.0432, -0.0876, 0.0654, -0.0211]'::jsonb,
    'face-api.js'
FROM funcionario f
JOIN usuario u ON u.id_usuario = f.id_usuario
WHERE u.email = 'maria.santos@techponto.com'
ON CONFLICT (id_funcionario) DO NOTHING;
