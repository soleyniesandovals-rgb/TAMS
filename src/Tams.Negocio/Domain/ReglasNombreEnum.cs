namespace Tams.Negocio.Domain;

/// <summary>
/// Interpreta un valor de enum recibido como texto aceptando solo sus nombres
/// (RD-07, corrección posterior a la entrega de la Asignación 3).
/// <c>Enum.TryParse</c> acepta textos numéricos como "0" y combinaciones como
/// "Presente,Ausente", que no son nombres del enum; aquí solo se aceptan los
/// nombres de <see cref="Enum.GetNames{TEnum}"/>, sin distinguir mayúsculas
/// y recortando los espacios de los extremos.
/// </summary>
public static class ReglasNombreEnum
{
    /// <summary>
    /// Devuelve el valor del enum cuando <paramref name="texto"/> coincide con uno
    /// de sus nombres (sin distinguir mayúsculas y tras recortar espacios); en
    /// cualquier otro caso, incluidos null, vacío y textos numéricos, devuelve false
    /// (RD-07, corrección de la A3).
    /// </summary>
    public static bool TryObtener<TEnum>(string? texto, out TEnum valor)
        where TEnum : struct, Enum
    {
        valor = default;

        if (string.IsNullOrWhiteSpace(texto))
        {
            return false;
        }

        var normalizado = texto.Trim();

        foreach (var nombre in Enum.GetNames<TEnum>())
        {
            if (string.Equals(nombre, normalizado, StringComparison.OrdinalIgnoreCase))
            {
                valor = Enum.Parse<TEnum>(nombre);
                return true;
            }
        }

        return false;
    }
}
