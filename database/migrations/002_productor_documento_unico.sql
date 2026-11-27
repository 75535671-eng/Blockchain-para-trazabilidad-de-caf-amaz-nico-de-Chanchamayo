DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uq_productores_documento'
      AND conrelid = 'productores'::regclass
  ) THEN
    ALTER TABLE productores
      ADD CONSTRAINT uq_productores_documento UNIQUE (documento_identidad);
  END IF;
END $$;
