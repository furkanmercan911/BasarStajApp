using NetTopologySuite.Geometries;

namespace BasarStajApp.DTOs
{
    public class ObjectCreateDto
    {
        public string Name { get; set; } = string.Empty;
        public Geometry Geometry { get; set; } = null!;
    }
}