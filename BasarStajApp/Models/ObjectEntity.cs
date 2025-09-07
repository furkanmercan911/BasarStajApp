using NetTopologySuite.Geometries;

namespace BasarStajApp.Models
{
    public class ObjectEntity
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public Geometry Geometry { get; set; } = null!;
    }
}