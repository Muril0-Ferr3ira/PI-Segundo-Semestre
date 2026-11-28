-- ============================================================================
-- PROJETO INTEGRADOR: SISTEMA DE CONTROLE DE PONTO ELETRÔNICO
-- BANCO DE DADOS: PostgreSQL (Supabase)
-- ARQUIVO: schema_supabase_controle_ponto.sql
-- ============================================================================

-- Habilita extensão pgcrypto para criptografia/hashing se necessário
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TIPOS ENUM PERSONALIZADOS
-- ============================================================================
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tipo_ponto') THEN
        CREATE TYPE tipo_ponto AS ENUM ('entrada', 'inicio_intervalo', 'fim_intervalo', 'saida');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'status_ponto') THEN
        CREATE TYPE status_ponto AS ENUM ('valido', 'fora_do_raio', 'biometria_invalida', 'pendente', 'ajustado');
    ELSE
        ALTER TYPE status_ponto ADD VALUE IF NOT EXISTS 'biometria_invalida';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'status_aprovacao') THEN
        CREATE TYPE status_aprovacao AS ENUM ('pendente', 'aprovada', 'rejeitada');
    END IF;
END $$;

-- ============================================================================
-- 2. TABELA: USUARIO
-- ============================================================================
CREATE TABLE IF NOT EXISTS usuario (
    id_usuario    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email         VARCHAR(150) NOT NULL,
    nome          VARCHAR(120) NOT NULL,
    senha         VARCHAR(255) NOT NULL,
    role          VARCHAR(20) NOT NULL DEFAULT 'funcionario',
    ativo         BOOLEAN NOT NULL DEFAULT TRUE,
    data_cadastro TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_usuario_email UNIQUE (email)
);

-- ============================================================================
-- 3. TABELA: EMPRESA
-- ============================================================================
CREATE TABLE IF NOT EXISTS empresa (
    id_empresa     INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(150) NOT NULL,
    cnpj           CHAR(14) NOT NULL,
    local_trabalho VARCHAR(255) NOT NULL,
    latitude       NUMERIC(10,8) NOT NULL,
    longitude      NUMERIC(11,8) NOT NULL,
    raio_permitido INT NOT NULL, -- Raio de tolerância em metros para validação do ponto
    CONSTRAINT uq_empresa_cnpj UNIQUE (cnpj)
);

-- ============================================================================
-- 4. TABELA: FUNCIONARIO (Relação 1:1 com usuario)
-- ============================================================================
CREATE TABLE IF NOT EXISTS funcionario (
    id_funcionario       INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_usuario           BIGINT NOT NULL,
    id_empresa           INT NOT NULL,
    cargo                VARCHAR(100) NOT NULL,
    carga_horaria_diaria INT NOT NULL DEFAULT 480, -- Padrão 8 horas = 480 minutos
    data_admissao        DATE NOT NULL,
    data_desligamento    DATE NULL,
    CONSTRAINT uq_funcionario_usuario UNIQUE (id_usuario),
    CONSTRAINT fk_funcionario_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuario (id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_funcionario_empresa FOREIGN KEY (id_empresa)
        REFERENCES empresa (id_empresa)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ============================================================================
-- 5. TABELA: GESTOR (Relação 1:1 com usuario)
-- ============================================================================
CREATE TABLE IF NOT EXISTS gestor (
    id_gestor    INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_usuario   BIGINT NOT NULL,
    id_empresa   INT NOT NULL,
    departamento VARCHAR(100) NOT NULL,
    CONSTRAINT uq_gestor_usuario UNIQUE (id_usuario),
    CONSTRAINT fk_gestor_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuario (id_usuario)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_gestor_empresa FOREIGN KEY (id_empresa)
        REFERENCES empresa (id_empresa)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- ============================================================================
-- 6. TABELA: PONTO
-- ============================================================================
CREATE TABLE IF NOT EXISTS ponto (
    id_ponto            INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nsr                 BIGINT NULL,
    id_funcionario      INT NOT NULL,
    tipo                tipo_ponto NOT NULL,
    data_hora           TIMESTAMPTZ NOT NULL,
    registrado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    latitude            NUMERIC(10,8) NOT NULL,
    longitude           NUMERIC(11,8) NOT NULL,
    distancia_calculada NUMERIC(10,2) NULL, -- Distância calculada em metros até a sede
    foto_batida_url     VARCHAR(500) NULL,  -- Foto capturada no momento da batida (Supabase Storage)
    score_biometria     NUMERIC(5,4) NULL,  -- Distância euclidiana com a referência cadastrada (menor = mais parecido)
    biometria_validada  BOOLEAN NOT NULL DEFAULT FALSE, -- Flag indicando se a face foi reconhecida com sucesso
    status              status_ponto NOT NULL DEFAULT 'pendente',
    hash_comprovante    VARCHAR(64) NULL,
    CONSTRAINT uq_ponto_nsr UNIQUE (nsr),
    CONSTRAINT uq_ponto_funcionario_par UNIQUE (id_ponto, id_funcionario),
    CONSTRAINT fk_ponto_funcionario FOREIGN KEY (id_funcionario)
        REFERENCES funcionario (id_funcionario)
        ON UPDATE CASCADE ON DELETE RESTRICT
);

-- Índices estratégicos para performance (Skill: sql-and-database-optimization)
CREATE INDEX IF NOT EXISTS idx_ponto_func_data ON ponto (id_funcionario, data_hora);
CREATE INDEX IF NOT EXISTS idx_ponto_status ON ponto (status);

-- ============================================================================
-- 7. TABELA: BANCO_HORAS
-- ============================================================================
CREATE TABLE IF NOT EXISTS banco_horas (
    id_banco_horas      INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_funcionario      INT NOT NULL,
    mes_referencia      DATE NOT NULL, -- Sempre o primeiro dia do mês (ex: 2026-10-01)
    minutos_trabalhados INT NOT NULL DEFAULT 0,
    minutos_extras      INT NOT NULL DEFAULT 0,
    minutos_devidos     INT NOT NULL DEFAULT 0,
    saldo_minutos       INT NOT NULL DEFAULT 0,
    fechado             BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT uq_banco_func_mes UNIQUE (id_funcionario, mes_referencia),
    CONSTRAINT fk_banco_horas_funcionario FOREIGN KEY (id_funcionario)
        REFERENCES funcionario (id_funcionario)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chk_banco_horas_mes CHECK (EXTRACT(DAY FROM mes_referencia) = 1)
);

CREATE INDEX IF NOT EXISTS idx_banco_horas_mes ON banco_horas (mes_referencia);

-- ============================================================================
-- 8. TABELA: JUSTIFICATIVA
-- ============================================================================
CREATE TABLE IF NOT EXISTS justificativa (
    id_justificativa INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_funcionario   INT NOT NULL,
    id_ponto         INT NULL,
    id_gestor        INT NULL,
    tipo             VARCHAR(50) NOT NULL,
    descricao        TEXT NULL,
    anexo            VARCHAR(255) NULL,
    status           status_aprovacao NOT NULL DEFAULT 'pendente',
    data_envio       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    decidido_em      TIMESTAMPTZ NULL,
    observacao_gestor TEXT NULL,
    CONSTRAINT uq_justificativa_ponto UNIQUE (id_ponto),
    CONSTRAINT fk_justificativa_funcionario FOREIGN KEY (id_funcionario)
        REFERENCES funcionario (id_funcionario)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_justificativa_ponto_func FOREIGN KEY (id_ponto, id_funcionario)
        REFERENCES ponto (id_ponto, id_funcionario)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_justificativa_gestor FOREIGN KEY (id_gestor)
        REFERENCES gestor (id_gestor)
        ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_justificativa_status ON justificativa (status);
CREATE INDEX IF NOT EXISTS idx_justificativa_func ON justificativa (id_funcionario);

-- ============================================================================
-- 9. TABELA: AJUSTE_PONTO
-- ============================================================================
CREATE TABLE IF NOT EXISTS ajuste_ponto (
    id_ajustes         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_ponto           INT NOT NULL,
    id_solicitante     INT NOT NULL,
    id_gestor          INT NULL,
    horario_anterior   TIMESTAMPTZ NOT NULL,
    novo_horario       TIMESTAMPTZ NOT NULL,
    motivo             VARCHAR(255) NOT NULL,
    status             status_aprovacao NOT NULL DEFAULT 'pendente',
    data_solicitacao   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    decidido_em        TIMESTAMPTZ NULL,
    observacao_decisao VARCHAR(255) NULL,
    CONSTRAINT fk_ajuste_ponto FOREIGN KEY (id_ponto, id_solicitante)
        REFERENCES ponto (id_ponto, id_funcionario)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_ajuste_gestor FOREIGN KEY (id_gestor)
        REFERENCES gestor (id_gestor)
        ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_ajuste_status ON ajuste_ponto (status);
CREATE INDEX IF NOT EXISTS idx_ajuste_solicitante ON ajuste_ponto (id_solicitante);

-- ============================================================================
-- 10. TABELA: BIOMETRIA_FACIAL (Perfil de Referência do Funcionário)
-- ============================================================================
CREATE TABLE IF NOT EXISTS biometria_facial (
    id_biometria        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_funcionario      INT NOT NULL,
    foto_referencia_url VARCHAR(500) NOT NULL, -- Foto oficial cadastrada no Supabase Storage
    face_descriptor     JSONB NOT NULL,        -- Array JSON com os 128 floats de características faciais
    modelo_ia           VARCHAR(50) NOT NULL DEFAULT 'face-api.js',
    ativo               BOOLEAN NOT NULL DEFAULT TRUE,
    cadastrado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_biometria_funcionario UNIQUE (id_funcionario),
    CONSTRAINT fk_biometria_funcionario FOREIGN KEY (id_funcionario)
        REFERENCES funcionario (id_funcionario)
        ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_biometria_funcionario ON biometria_facial (id_funcionario);

-- ============================================================================
-- 11. FUNÇÃO E TRIGGER: CÁLCULO AUTOMÁTICO DE DISTÂNCIA (HAVERSINE)
-- ============================================================================
CREATE OR REPLACE FUNCTION calcular_distancia_ponto()
RETURNS TRIGGER AS $$
DECLARE
    emp_lat NUMERIC(10,8);
    emp_lon NUMERIC(11,8);
    emp_raio INT;
    d_lat NUMERIC;
    d_lon NUMERIC;
    a NUMERIC;
    c NUMERIC;
    distancia NUMERIC;
    raio_terra CONSTANT NUMERIC := 6371000; -- Raio médio da Terra em metros
BEGIN
    -- Busca as coordenadas da empresa vinculada ao funcionário
    SELECT e.latitude, e.longitude, e.raio_permitido
    INTO emp_lat, emp_lon, emp_raio
    FROM funcionario f
    JOIN empresa e ON e.id_empresa = f.id_empresa
    WHERE f.id_funcionario = NEW.id_funcionario;

    IF emp_lat IS NOT NULL AND NEW.latitude IS NOT NULL THEN
        -- Fórmula de Haversine em radianos
        d_lat := radians(NEW.latitude - emp_lat);
        d_lon := radians(NEW.longitude - emp_lon);
        
        a := sin(d_lat / 2.0)^2 + 
             cos(radians(emp_lat)) * cos(radians(NEW.latitude)) * sin(d_lon / 2.0)^2;
             
        c := 2.0 * atan2(sqrt(a), sqrt(1.0 - a));
        distancia := round(raio_terra * c, 2);
        
        NEW.distancia_calculada := distancia;
        
        IF distancia > emp_raio THEN
            NEW.status := 'fora_do_raio';
        ELSIF NEW.biometria_validada = FALSE THEN
            NEW.status := 'biometria_invalida';
        ELSE
            NEW.status := 'valido';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_calcular_distancia_ponto ON ponto;
CREATE TRIGGER trg_calcular_distancia_ponto
BEFORE INSERT ON ponto
FOR EACH ROW
EXECUTE FUNCTION calcular_distancia_ponto();

-- ============================================================================
-- 12. FUNÇÕES DE BIOMETRIA: COMPARAÇÃO EUCLIDIANA E VALIDAÇÃO VIA RPC
-- ============================================================================

-- 12.1 Calcula a distância euclidiana entre dois arrays JSONB de floats (Ex: 128 dimensões)
CREATE OR REPLACE FUNCTION calcular_distancia_euclidiana(vetor_a JSONB, vetor_b JSONB)
RETURNS NUMERIC AS $$
DECLARE
    len INT;
    soma NUMERIC := 0;
    diff NUMERIC;
    i INT;
BEGIN
    len := jsonb_array_length(vetor_a);
    IF len IS NULL OR len != jsonb_array_length(vetor_b) THEN
        RETURN NULL;
    END IF;

    FOR i IN 0..(len - 1) LOOP
        diff := (vetor_a->>i)::NUMERIC - (vetor_b->>i)::NUMERIC;
        soma := soma + (diff * diff);
    END LOOP;

    RETURN ROUND(SQRT(soma), 4);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 12.2 Função RPC do Supabase para validar a foto da batida com a biometria cadastrada
CREATE OR REPLACE FUNCTION validar_biometria_facial(
    p_id_funcionario INT,
    p_vetor_captura  JSONB,
    p_limiar         NUMERIC DEFAULT 0.55
)
RETURNS JSONB AS $$
DECLARE
    v_ref_descriptor JSONB;
    v_score NUMERIC;
    v_valido BOOLEAN;
    v_mensagem TEXT;
BEGIN
    -- Busca o descritor facial cadastrado do funcionário
    SELECT face_descriptor
    INTO v_ref_descriptor
    FROM biometria_facial
    WHERE id_funcionario = p_id_funcionario AND ativo = TRUE;

    IF v_ref_descriptor IS NULL THEN
        RETURN jsonb_build_object(
            'valido', FALSE,
            'score', NULL,
            'mensagem', 'Biometria de referência não cadastrada para este funcionário'
        );
    END IF;

    -- Calcula a distância euclidiana entre o vetor capturado e o cadastrado
    v_score := calcular_distancia_euclidiana(v_ref_descriptor, p_vetor_captura);

    IF v_score IS NULL THEN
        RETURN jsonb_build_object(
            'valido', FALSE,
            'score', NULL,
            'mensagem', 'Formato ou tamanho dos vetores faciais incompatível'
        );
    END IF;

    -- Quanto menor a distância euclidiana, mais similares são os rostos
    -- Tolerância recomendada padrão: <= 0.55
    IF v_score <= p_limiar THEN
        v_valido := TRUE;
        v_mensagem := 'Biometria facial autenticada com sucesso';
    ELSE
        v_valido := FALSE;
        v_mensagem := 'Rosto detectado não confere com a referência cadastrada';
    END IF;

    RETURN jsonb_build_object(
        'valido', v_valido,
        'score', v_score,
        'limiar_usado', p_limiar,
        'mensagem', v_mensagem
    );
END;
$$ LANGUAGE plpgsql STABLE;

-- ============================================================================
-- 13. TABELA DE TOKENS SANCTUM E ROW LEVEL SECURITY (RLS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS personal_access_tokens (
    id BIGSERIAL PRIMARY KEY,
    tokenable_type VARCHAR(255) NOT NULL,
    tokenable_id BIGINT NOT NULL,
    name TEXT NOT NULL,
    token VARCHAR(64) NOT NULL UNIQUE,
    abilities TEXT NULL,
    last_used_at TIMESTAMPTZ NULL,
    expires_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NULL,
    updated_at TIMESTAMPTZ NULL
);

CREATE INDEX IF NOT EXISTS personal_access_tokens_tokenable_idx
    ON personal_access_tokens (tokenable_type, tokenable_id);

ALTER TABLE usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE empresa ENABLE ROW LEVEL SECURITY;
ALTER TABLE funcionario ENABLE ROW LEVEL SECURITY;
ALTER TABLE gestor ENABLE ROW LEVEL SECURITY;
ALTER TABLE ponto ENABLE ROW LEVEL SECURITY;
ALTER TABLE banco_horas ENABLE ROW LEVEL SECURITY;
ALTER TABLE justificativa ENABLE ROW LEVEL SECURITY;
ALTER TABLE ajuste_ponto ENABLE ROW LEVEL SECURITY;
ALTER TABLE biometria_facial ENABLE ROW LEVEL SECURITY;
ALTER TABLE personal_access_tokens ENABLE ROW LEVEL SECURITY;
