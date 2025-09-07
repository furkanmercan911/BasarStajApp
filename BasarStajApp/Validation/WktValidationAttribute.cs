using System.ComponentModel.DataAnnotations;

namespace BasarStajApp.Validation;

[AttributeUsage(AttributeTargets.Property | AttributeTargets.Field, AllowMultiple = false)]
public sealed class WktAttribute : ValidationAttribute
{
    private static readonly string[] AllowedPrefixes = new[]
    {
        "POINT", "LINESTRING", "POLYGON",
        "MULTIPOINT", "MULTILINESTRING", "MULTIPOLYGON",
        "GEOMETRYCOLLECTION"
    };

    protected override ValidationResult? IsValid(object? value, ValidationContext validationContext)
    {
        if (value is not string s || string.IsNullOrWhiteSpace(s))
            return new ValidationResult("WKT boş olamaz.");

        var trimmed = s.Trim().ToUpperInvariant();
        var startsOk = AllowedPrefixes.Any(p => trimmed.StartsWith(p + "(") || trimmed.StartsWith(p + " Z(") || trimmed.StartsWith(p + " M(") || trimmed.StartsWith(p + " ZM("));
        var hasParens = trimmed.Contains('(') && trimmed.EndsWith(')');

        if (!startsOk || !hasParens)
            return new ValidationResult("Geçersiz WKT formatı.");

        return ValidationResult.Success;
    }
}