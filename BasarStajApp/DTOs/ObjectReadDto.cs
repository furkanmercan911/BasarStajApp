using NetTopologySuite.Geometries;
using BasarStajApp.Extensions;

namespace BasarStajApp.DTOs
{
    public class ObjectReadDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Wkt { get; set; } = string.Empty;
        
        [System.Text.Json.Serialization.JsonIgnore]
        public Geometry Geometry { get; set; } = null!;
        
        public void SetGeometry(Geometry geometry)
        {
            Geometry = geometry;
            Wkt = geometry?.ToWkt() ?? string.Empty;
        }
    }
}