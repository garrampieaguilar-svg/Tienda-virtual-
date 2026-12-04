-- =====================================================================
-- 0008 · LÍMITE DE PEDIDOS (contra spam y pedidos falsos)
--
-- Cualquiera puede comprar sin cuenta, así que sin un tope alguien podría
-- llenar el panel de pedidos falsos. Este trigger corre antes de guardar
-- cada pedido y lo rechaza si se pasa de alguno de estos topes:
--
--   · por teléfono: 5 pedidos por hora
--   · en toda la tienda: 100 pedidos cada 10 minutos
--
-- El mensaje sale en español y se le muestra a quien compra (create_order
-- lo devuelve tal cual). Si algún día necesitás otros números, cambiá las
-- dos constantes de abajo y volvé a ejecutar este archivo.
-- =====================================================================

create or replace function public.orders_limitar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_max_por_telefono constant int := 5;    -- por hora
  c_max_total        constant int := 100;  -- cada 10 minutos
  v_digitos text := regexp_replace(new.customer_phone, '\D', '', 'g');
  v_cantidad int;
begin
  select count(*) into v_cantidad
    from public.orders
   where created_at > now() - interval '1 hour'
     and regexp_replace(customer_phone, '\D', '', 'g') = v_digitos;
  if v_cantidad >= c_max_por_telefono then
    raise exception 'Ya hiciste varios pedidos en la última hora. Esperá un rato o escribinos por WhatsApp.';
  end if;

  select count(*) into v_cantidad
    from public.orders
   where created_at > now() - interval '10 minutes';
  if v_cantidad >= c_max_total then
    raise exception 'Estamos recibiendo muchos pedidos en este momento. Probá de nuevo en unos minutos.';
  end if;

  return new;
end;
$$;

drop trigger if exists orders_limitar on public.orders;
create trigger orders_limitar
  before insert on public.orders
  for each row execute function public.orders_limitar();
