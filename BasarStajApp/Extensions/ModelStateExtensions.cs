using Microsoft.AspNetCore.Mvc.ModelBinding;

namespace BasarStajApp.Extensions;

public static class ModelStateExtensions
{
    public static List<string> ToErrorList(this ModelStateDictionary modelState)
        => modelState
            .Where(kvp => kvp.Value!.Errors.Count > 0)
            .SelectMany(kvp => kvp.Value!.Errors.Select(e => string.IsNullOrWhiteSpace(e.ErrorMessage) ? "Geçersiz değer." : e.ErrorMessage))
            .ToList();
}