using BasarStajApp.Validation;

namespace BasarStajApp.DTOs
{
    public class ObjectUpdateWktDto
    {
        public string Name { get; set; } = string.Empty;
        
        [Wkt]
        public string Wkt { get; set; } = string.Empty;
    }
}
