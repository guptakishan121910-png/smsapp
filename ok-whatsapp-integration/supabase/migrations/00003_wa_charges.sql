-- WhatsApp Charges table for per-category pricing
CREATE TABLE IF NOT EXISTS public.wa_charges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL UNIQUE,
  amount NUMERIC(10, 4) NOT NULL DEFAULT 0,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.wa_charges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage WA charges" ON public.wa_charges;
CREATE POLICY "Admins manage WA charges" ON public.wa_charges
  FOR ALL USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

DROP POLICY IF EXISTS "All users view WA charges" ON public.wa_charges;
CREATE POLICY "All users view WA charges" ON public.wa_charges
  FOR SELECT USING (true);

INSERT INTO public.wa_charges (category, amount, description) VALUES
  ('marketing', 0.0800, 'Marketing message template'),
  ('utility', 0.0500, 'Utility message template'),
  ('authentication', 0.0300, 'Authentication/OTP template'),
  ('service', 0.0400, 'Customer service message')
ON CONFLICT (category) DO NOTHING;
