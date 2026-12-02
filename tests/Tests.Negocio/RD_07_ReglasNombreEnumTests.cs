using Tams.Negocio.Domain;
using Tams.Negocio.Domain.Enums;
using Xunit;

namespace Tests.Negocio;

/// <summary>
/// Pruebas de la regla de nombres exactos de enum del módulo de negocio
/// (RD-07, corrección posterior a la entrega de la Asignación 3).
/// </summary>
public class RD_07_ReglasNombreEnumTests
{
    [Theory]
    [InlineData("Presente", EstadoAsistencia.Presente)]
    [InlineData("presente", EstadoAsistencia.Presente)]
    [InlineData("  Tardanza  ", EstadoAsistencia.Tardanza)]
    public void RD_07_TryObtener_EstadoAsistencia_AceptaElNombreSinDistinguirMayusculas(
        string texto,
        EstadoAsistencia esperado)
    {
        // Preparar: el nombre llega con otras mayúsculas o con espacios en los extremos.
        // Actuar
        var encontrado = ReglasNombreEnum.TryObtener<EstadoAsistencia>(texto, out var valor);

        // Verificar
        Assert.True(encontrado);
        Assert.Equal(esperado, valor);
    }

    [Theory]
    [InlineData("ComercioYMercadeo", TipoTecnico.ComercioYMercadeo)]
    [InlineData(
        "desarrolloadministracionaplicacionesinformaticas",
        TipoTecnico.DesarrolloAdministracionAplicacionesInformaticas)]
    public void RD_07_TryObtener_TipoTecnico_AceptaElNombreSinDistinguirMayusculas(
        string texto,
        TipoTecnico esperado)
    {
        // Preparar: el nombre llega en minúsculas o con la capitalización del enum.
        // Actuar
        var encontrado = ReglasNombreEnum.TryObtener<TipoTecnico>(texto, out var valor);

        // Verificar
        Assert.True(encontrado);
        Assert.Equal(esperado, valor);
    }

    [Theory]
    [InlineData("0")]
    [InlineData("1")]
    [InlineData("-1")]
    [InlineData("99")]
    [InlineData("Presente,Ausente")]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData(null)]
    [InlineData("Enfermo")]
    public void RD_07_TryObtener_TextoQueNoEsUnNombre_DevuelveFalse(string? texto)
    {
        // Preparar: un texto que no es ninguno de los nombres de los enums.
        // Actuar
        var encontradoAsistencia = ReglasNombreEnum.TryObtener<EstadoAsistencia>(
            texto,
            out var asistencia);
        var encontradoTecnico = ReglasNombreEnum.TryObtener<TipoTecnico>(
            texto,
            out var tecnico);

        // Verificar: los números y las combinaciones con comas no son nombres válidos.
        Assert.False(encontradoAsistencia);
        Assert.False(encontradoTecnico);
        Assert.Equal(default, asistencia);
        Assert.Equal(default, tecnico);
    }
}
