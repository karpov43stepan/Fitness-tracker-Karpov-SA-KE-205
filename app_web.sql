--
-- PostgreSQL database dump
--

\restrict 7qZc5ZsS0LMN904YUbTR14uhqOfvaIbezQrCWpHNRqbag7W4nasJBlyVMhjLWiX

-- Dumped from database version 19.0
-- Dumped by pg_dump version 19.0

-- Started on 2026-12-18 17:26:54

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 6 (class 2615 OID 16398)
-- Name: auth; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA auth;


--
-- TOC entry 2 (class 3079 OID 16399)
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA auth;


--
-- TOC entry 5155 (class 0 OID 0)
-- Dependencies: 2
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- TOC entry 273 (class 1255 OID 16453)
-- Name: get_jwt_token(json); Type: FUNCTION; Schema: auth; Owner: -
--

CREATE FUNCTION auth.get_jwt_token(payload json) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    SET search_path TO 'auth', 'public', 'pg_temp'
    AS $$
DECLARE
  jwt_secret  TEXT := 'a60c74c2-6273-494f-b39e-8deb94567487';
  jwt_header  TEXT := auth.to_base64url(convert_to('{"alg":"HS256","typ":"JWT"}', 'UTF8'));
  jwt_payload TEXT := auth.to_base64url(convert_to(payload::text, 'UTF8'));
BEGIN
  RETURN jwt_header || '.' || jwt_payload || '.' ||
         auth.to_base64url(auth.hmac(jwt_header || '.' || jwt_payload, jwt_secret, 'sha256'));
END $$;


--
-- TOC entry 272 (class 1255 OID 16452)
-- Name: to_base64url(bytea); Type: FUNCTION; Schema: auth; Owner: -
--

CREATE FUNCTION auth.to_base64url(b bytea) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'pg_temp'
    AS $$
  SELECT rtrim(replace(replace(replace(encode(b, 'base64'), chr(10), ''), '+','-'), '/','_'), '=');
$$;


--
-- TOC entry 287 (class 1255 OID 16512)
-- Name: check_pulse_safety(date, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.check_pulse_safety(p_birth_date date, p_pulse integer) RETURNS json
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_age INTEGER;
    v_max_safe_pulse INTEGER;
BEGIN
    v_age := EXTRACT(YEAR FROM AGE(CURRENT_DATE, p_birth_date));
    v_max_safe_pulse := 220 - v_age;
    
    IF p_pulse > v_max_safe_pulse THEN
        RETURN json_build_object(
            'status', 'warning',
            'message', 'Превышен безопасный пульс!',
            'age', v_age,
            'max_allowed_pulse', v_max_safe_pulse,
            'current_pulse', p_pulse,
            'recommendation', 'Снизьте интенсивность тренировки'
        );
    ELSE
        RETURN json_build_object(
            'status', 'ok',
            'message', 'Пульс в норме',
            'age', v_age,
            'max_allowed_pulse', v_max_safe_pulse,
            'current_pulse', p_pulse
        );
    END IF;
END $$;


--
-- TOC entry 5156 (class 0 OID 0)
-- Dependencies: 287
-- Name: FUNCTION check_pulse_safety(p_birth_date date, p_pulse integer); Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON FUNCTION public.check_pulse_safety(p_birth_date date, p_pulse integer) IS 'Проверка безопасности пульса (формула: 220 - возраст)';


--
-- TOC entry 285 (class 1255 OID 16454)
-- Name: login(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.login(username text, password text) RETURNS json
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'auth', 'public', 'pg_temp'
    AS $$
DECLARE
   u      RECORD;
   claims JSON;
BEGIN
   SELECT usr.login, usr.name, usr.pass_hash, usr.role,
          shobj_description(r.oid, 'pg_authid') AS role_name
     INTO u
     FROM auth.users usr
          LEFT JOIN pg_roles r ON r.rolname = usr.role
    WHERE usr.login = username;
   IF NOT FOUND OR u.pass_hash <> auth.crypt(password, u.pass_hash) THEN
      PERFORM pg_sleep(0.3);
      RAISE EXCEPTION 'Неверный логин или пароль' USING ERRCODE = '28000';
   END IF;
   IF u.role_name IS NULL THEN
      PERFORM pg_sleep(0.3);
      RAISE EXCEPTION 'У пользователя задана некорректная роль' USING ERRCODE = '28000';
   END IF;
   claims := json_build_object(
     'role',     u.role,
     'roleName', u.role_name,
     'isAdmin',  u.role = 'app_admin',
     'login',    u.login,
     'name',     u.name,
     'exp',      extract(epoch FROM now() + INTERVAL '8 hours')::bigint
   );
   RETURN json_build_object('token', auth.get_jwt_token(claims));
END $$;


--
-- TOC entry 286 (class 1255 OID 16455)
-- Name: me(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.me() RETURNS jsonb
    LANGUAGE sql
    SET search_path TO 'pg_catalog'
    AS $$
  SELECT coalesce(nullif(current_setting('request.jwt.claims', true), ''),
                  '{"role": "anon", "isAdmin": false}')::jsonb;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 228 (class 1259 OID 16438)
-- Name: users; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.users (
    id integer NOT NULL,
    login text NOT NULL,
    role text NOT NULL,
    name text NOT NULL,
    pass_hash text NOT NULL
);


--
-- TOC entry 227 (class 1259 OID 16437)
-- Name: users_id_seq; Type: SEQUENCE; Schema: auth; Owner: -
--

ALTER TABLE auth.users ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME auth.users_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 232 (class 1259 OID 16468)
-- Name: activity_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.activity_types (
    id integer NOT NULL,
    name character varying(64) NOT NULL
);


--
-- TOC entry 5157 (class 0 OID 0)
-- Dependencies: 232
-- Name: TABLE activity_types; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.activity_types IS 'Справочник типов физической активности';


--
-- TOC entry 5158 (class 0 OID 0)
-- Dependencies: 232
-- Name: COLUMN activity_types.name; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.activity_types.name IS 'Наименование активности';


--
-- TOC entry 231 (class 1259 OID 16467)
-- Name: activity_types_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.activity_types_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5159 (class 0 OID 0)
-- Dependencies: 231
-- Name: activity_types_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.activity_types_id_seq OWNED BY public.activity_types.id;


--
-- TOC entry 234 (class 1259 OID 16479)
-- Name: daily_metrics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.daily_metrics (
    id integer NOT NULL,
    activity_type_id integer NOT NULL,
    metric_date date NOT NULL,
    steps integer NOT NULL,
    calories integer NOT NULL,
    sleep_seconds integer NOT NULL,
    avg_pulse integer NOT NULL,
    goal_category_id integer,
    goal_target integer,
    note character varying(255),
    CONSTRAINT daily_metrics_avg_pulse_check CHECK (((avg_pulse > 30) AND (avg_pulse < 250))),
    CONSTRAINT daily_metrics_calories_check CHECK ((calories >= 0)),
    CONSTRAINT daily_metrics_goal_target_check CHECK ((goal_target > 0)),
    CONSTRAINT daily_metrics_sleep_seconds_check CHECK (((sleep_seconds >= 0) AND (sleep_seconds <= 86400))),
    CONSTRAINT daily_metrics_steps_check CHECK ((steps >= 0))
);


--
-- TOC entry 5160 (class 0 OID 0)
-- Dependencies: 234
-- Name: TABLE daily_metrics; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.daily_metrics IS 'Ежедневные метрики фитнес-трекера';


--
-- TOC entry 5161 (class 0 OID 0)
-- Dependencies: 234
-- Name: COLUMN daily_metrics.activity_type_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.daily_metrics.activity_type_id IS 'Тип активности (FK на activity_types)';


--
-- TOC entry 5162 (class 0 OID 0)
-- Dependencies: 234
-- Name: COLUMN daily_metrics.metric_date; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.daily_metrics.metric_date IS 'Дата метрики';


--
-- TOC entry 5163 (class 0 OID 0)
-- Dependencies: 234
-- Name: COLUMN daily_metrics.steps; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.daily_metrics.steps IS 'Количество шагов';


--
-- TOC entry 5164 (class 0 OID 0)
-- Dependencies: 234
-- Name: COLUMN daily_metrics.calories; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.daily_metrics.calories IS 'Сожженные калории';


--
-- TOC entry 5165 (class 0 OID 0)
-- Dependencies: 234
-- Name: COLUMN daily_metrics.sleep_seconds; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.daily_metrics.sleep_seconds IS 'Продолжительность сна в секундах';


--
-- TOC entry 5166 (class 0 OID 0)
-- Dependencies: 234
-- Name: COLUMN daily_metrics.avg_pulse; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.daily_metrics.avg_pulse IS 'Средний пульс за день';


--
-- TOC entry 5167 (class 0 OID 0)
-- Dependencies: 234
-- Name: COLUMN daily_metrics.goal_category_id; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.daily_metrics.goal_category_id IS 'Цель дня (FK на goal_categories)';


--
-- TOC entry 5168 (class 0 OID 0)
-- Dependencies: 234
-- Name: COLUMN daily_metrics.goal_target; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.daily_metrics.goal_target IS 'Целевое значение (например, 10000 шагов)';


--
-- TOC entry 5169 (class 0 OID 0)
-- Dependencies: 234
-- Name: COLUMN daily_metrics.note; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.daily_metrics.note IS 'Примечание к метрике';


--
-- TOC entry 233 (class 1259 OID 16478)
-- Name: daily_metrics_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.daily_metrics_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5170 (class 0 OID 0)
-- Dependencies: 233
-- Name: daily_metrics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.daily_metrics_id_seq OWNED BY public.daily_metrics.id;


--
-- TOC entry 230 (class 1259 OID 16457)
-- Name: goal_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.goal_categories (
    id integer NOT NULL,
    name character varying(64) NOT NULL
);


--
-- TOC entry 5171 (class 0 OID 0)
-- Dependencies: 230
-- Name: TABLE goal_categories; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.goal_categories IS 'Справочник типов целей фитнес-трекера';


--
-- TOC entry 5172 (class 0 OID 0)
-- Dependencies: 230
-- Name: COLUMN goal_categories.name; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.goal_categories.name IS 'Наименование цели';


--
-- TOC entry 229 (class 1259 OID 16456)
-- Name: goal_categories_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.goal_categories_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5173 (class 0 OID 0)
-- Dependencies: 229
-- Name: goal_categories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.goal_categories_id_seq OWNED BY public.goal_categories.id;


--
-- TOC entry 4961 (class 2604 OID 16471)
-- Name: activity_types id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity_types ALTER COLUMN id SET DEFAULT nextval('public.activity_types_id_seq'::regclass);


--
-- TOC entry 4962 (class 2604 OID 16482)
-- Name: daily_metrics id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_metrics ALTER COLUMN id SET DEFAULT nextval('public.daily_metrics_id_seq'::regclass);


--
-- TOC entry 4960 (class 2604 OID 16460)
-- Name: goal_categories id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.goal_categories ALTER COLUMN id SET DEFAULT nextval('public.goal_categories_id_seq'::regclass);


--
-- TOC entry 5143 (class 0 OID 16438)
-- Dependencies: 228
-- Data for Name: users; Type: TABLE DATA; Schema: auth; Owner: -
--

INSERT INTO auth.users VALUES (2, 'user2', 'app_admin', 'Воробьев Д.Н.', '$2a$06$dMEqBUZ5kqg6ZaF8jpm9gurkYfmuzv5E9LxwcxVedIpUMvZtxv4Xi');
INSERT INTO auth.users VALUES (1, 'user1', 'app_user', 'Карпов С.А.', '$2a$06$UwLWRuTBlb0vel.4kAw8I.cgtInR.g33/xNKBqKY0XwimAAFwy4Ye');


--
-- TOC entry 5147 (class 0 OID 16468)
-- Dependencies: 232
-- Data for Name: activity_types; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.activity_types VALUES (1, 'Ходьба');
INSERT INTO public.activity_types VALUES (2, 'Бег');
INSERT INTO public.activity_types VALUES (3, 'Плавание');
INSERT INTO public.activity_types VALUES (4, 'Велосипед');
INSERT INTO public.activity_types VALUES (5, 'Йога');
INSERT INTO public.activity_types VALUES (6, 'Силовая тренировка');
INSERT INTO public.activity_types VALUES (7, 'Растяжка');
INSERT INTO public.activity_types VALUES (8, 'Велоспорт');


--
-- TOC entry 5149 (class 0 OID 16479)
-- Dependencies: 234
-- Data for Name: daily_metrics; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.daily_metrics VALUES (20, 3, '2026-12-10', 3000, 2200, 28800, 70, 5, 10000, NULL);
INSERT INTO public.daily_metrics VALUES (24, 8, '2026-12-09', 15000, 2800, 21600, 88, 3, 20000, NULL);
INSERT INTO public.daily_metrics VALUES (25, 3, '2026-12-08', 4000, 2300, 25200, 74, 5, 10000, NULL);
INSERT INTO public.daily_metrics VALUES (26, 1, '2026-12-11', 6000, 1900, 28800, 65, 1, 8000, NULL);
INSERT INTO public.daily_metrics VALUES (3, 6, '2026-12-12', 2000, 2500, 25200, 90, 2, 3000, 'Зал');
INSERT INTO public.daily_metrics VALUES (31, 1, '2026-12-18', 10000, 2000, 28213, 78, 5, NULL, '');


--
-- TOC entry 5145 (class 0 OID 16457)
-- Dependencies: 230
-- Data for Name: goal_categories; Type: TABLE DATA; Schema: public; Owner: -
--

INSERT INTO public.goal_categories VALUES (1, 'Снижение веса');
INSERT INTO public.goal_categories VALUES (2, 'Набор массы');
INSERT INTO public.goal_categories VALUES (3, 'Выносливость');
INSERT INTO public.goal_categories VALUES (4, 'Гибкость');
INSERT INTO public.goal_categories VALUES (5, 'Общее здоровье');


--
-- TOC entry 5174 (class 0 OID 0)
-- Dependencies: 227
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: auth; Owner: -
--

SELECT pg_catalog.setval('auth.users_id_seq', 2, true);


--
-- TOC entry 5175 (class 0 OID 0)
-- Dependencies: 231
-- Name: activity_types_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.activity_types_id_seq', 11, true);


--
-- TOC entry 5176 (class 0 OID 0)
-- Dependencies: 233
-- Name: daily_metrics_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.daily_metrics_id_seq', 31, true);


--
-- TOC entry 5177 (class 0 OID 0)
-- Dependencies: 229
-- Name: goal_categories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.goal_categories_id_seq', 11, true);


--
-- TOC entry 4969 (class 2606 OID 16451)
-- Name: users users_login_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.users
    ADD CONSTRAINT users_login_key UNIQUE (login);


--
-- TOC entry 4971 (class 2606 OID 16449)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- TOC entry 4977 (class 2606 OID 16477)
-- Name: activity_types activity_types_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity_types
    ADD CONSTRAINT activity_types_name_key UNIQUE (name);


--
-- TOC entry 4979 (class 2606 OID 16475)
-- Name: activity_types activity_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity_types
    ADD CONSTRAINT activity_types_pkey PRIMARY KEY (id);


--
-- TOC entry 4984 (class 2606 OID 16498)
-- Name: daily_metrics daily_metrics_metric_date_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_metrics
    ADD CONSTRAINT daily_metrics_metric_date_key UNIQUE (metric_date);


--
-- TOC entry 4986 (class 2606 OID 16496)
-- Name: daily_metrics daily_metrics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_metrics
    ADD CONSTRAINT daily_metrics_pkey PRIMARY KEY (id);


--
-- TOC entry 4973 (class 2606 OID 16466)
-- Name: goal_categories goal_categories_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.goal_categories
    ADD CONSTRAINT goal_categories_name_key UNIQUE (name);


--
-- TOC entry 4975 (class 2606 OID 16464)
-- Name: goal_categories goal_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.goal_categories
    ADD CONSTRAINT goal_categories_pkey PRIMARY KEY (id);


--
-- TOC entry 4980 (class 1259 OID 16509)
-- Name: daily_metrics_activity_type_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX daily_metrics_activity_type_id_idx ON public.daily_metrics USING btree (activity_type_id);


--
-- TOC entry 4981 (class 1259 OID 16511)
-- Name: daily_metrics_goal_category_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX daily_metrics_goal_category_id_idx ON public.daily_metrics USING btree (goal_category_id);


--
-- TOC entry 4982 (class 1259 OID 16510)
-- Name: daily_metrics_metric_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX daily_metrics_metric_date_idx ON public.daily_metrics USING btree (metric_date);


--
-- TOC entry 4987 (class 2606 OID 16499)
-- Name: daily_metrics daily_metrics_activity_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_metrics
    ADD CONSTRAINT daily_metrics_activity_type_id_fkey FOREIGN KEY (activity_type_id) REFERENCES public.activity_types(id);


--
-- TOC entry 4988 (class 2606 OID 16504)
-- Name: daily_metrics daily_metrics_goal_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_metrics
    ADD CONSTRAINT daily_metrics_goal_category_id_fkey FOREIGN KEY (goal_category_id) REFERENCES public.goal_categories(id);


-- Completed on 2026-12-18 17:26:54

--
-- PostgreSQL database dump complete
--

\unrestrict 7qZc5ZsS0LMN904YUbTR14uhqOfvaIbezQrCWpHNRqbag7W4nasJBlyVMhjLWiX

