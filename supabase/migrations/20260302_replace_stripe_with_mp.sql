-- Reemplazá stripe por mp en profiles
ALTER TABLE profiles DROP COLUMN IF EXISTS stripe_account_id;
ALTER TABLE profiles ADD COLUMN mp_access_token text;
ALTER TABLE profiles ADD COLUMN mp_refresh_token text;
ALTER TABLE profiles ADD COLUMN mp_user_id text;
ALTER TABLE profiles ADD COLUMN mp_connected boolean DEFAULT false;

-- En purchases, guardamos el identificador del pago procesado por mp
ALTER TABLE purchases RENAME COLUMN stripe_payment_intent_id TO mp_payment_id;
