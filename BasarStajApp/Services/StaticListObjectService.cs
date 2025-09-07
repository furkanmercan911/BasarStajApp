using BasarStajApp.DTOs;
using BasarStajApp.Models;
using BasarStajApp.Interfaces;
using BasarStajApp.Responses;

namespace BasarStajApp.Services;

public class StaticListObjectService : IObjectService
{
    private readonly List<ObjectEntity> _items = new();
    private int _nextId = 1;
    private readonly object _lock = new();

    public ApiResponse<List<ObjectReadDto>> GetAll()
    {
        lock (_lock)
        {
            var list = _items.Select(MapToReadDto).ToList();
            return new ApiResponse<List<ObjectReadDto>>
            {
                Success = true,
                Data = list,
                    Message = "Nesneler başarıyla getirildi"
            };
        }
    }

            public ApiResponse<ObjectReadDto> GetById(int id)
        {
            lock (_lock)
            {
                var entity = _items.FirstOrDefault(x => x.Id == id);
                if (entity is null)
                {
                    return new ApiResponse<ObjectReadDto>
                    {
                        Success = false,
                        Message = "Nesne bulunamadı"
                    };
                }
                
                return new ApiResponse<ObjectReadDto>
                {
                    Success = true,
                    Data = MapToReadDto(entity),
                    Message = "Nesne başarıyla getirildi"
                };
            }
        }

    public ApiResponse<ObjectReadDto> Add(ObjectCreateDto dto)
    {
        lock (_lock)
        {
            var entity = new ObjectEntity
            {
                Id = _nextId++,
                Name = dto.Name.Trim(),
                Geometry = dto.Geometry
            };
            _items.Add(entity);
            return new ApiResponse<ObjectReadDto>
            {
                Success = true,
                Data = MapToReadDto(entity),
                    Message = "Nesne başarıyla oluşturuldu"
            };
        }
    }

    public ApiResponse<List<ObjectReadDto>> AddRange(List<ObjectCreateDto> dtos)
    {
        lock (_lock)
        {
            var created = new List<ObjectReadDto>();
            foreach (var dto in dtos)
            {
                var entity = new ObjectEntity
                {
                    Id = _nextId++,
                    Name = dto.Name.Trim(),
                    Geometry = dto.Geometry
                };
                _items.Add(entity);
                created.Add(MapToReadDto(entity));
            }
            return new ApiResponse<List<ObjectReadDto>>
            {
                Success = true,
                Data = created,
                    Message = "Nesneler başarıyla oluşturuldu"
            };
        }
    }

    public ApiResponse<ObjectReadDto> Update(int id, ObjectUpdateDto dto)
    {
        lock (_lock)
        {
            var entity = _items.FirstOrDefault(x => x.Id == id);
            if (entity is null)
            {
                return new ApiResponse<ObjectReadDto>
                {
                    Success = false,
                    Message = "Nesne bulunamadı"
                };
            }

            entity.Name = dto.Name.Trim();
            entity.Geometry = dto.Geometry;
            return new ApiResponse<ObjectReadDto>
            {
                Success = true,
                Data = MapToReadDto(entity),
                    Message = "Nesne başarıyla güncellendi"
            };
        }
    }

    public ApiResponse<bool> Delete(int id)
    {
        lock (_lock)
        {
            var entity = _items.FirstOrDefault(x => x.Id == id);
            var success = entity is not null && _items.Remove(entity);
            return new ApiResponse<bool>
            {
                Success = success,
                Data = success,
                    Message = success ? "Nesne başarıyla silindi" : "Nesne bulunamadı"
            };
        }
    }

    private static ObjectReadDto MapToReadDto(ObjectEntity e)
    {
        var dto = new ObjectReadDto
        {
            Id = e.Id,
            Name = e.Name
        };
        dto.SetGeometry(e.Geometry);
        return dto;
    }
}
