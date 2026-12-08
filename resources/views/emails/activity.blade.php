<x-mail::message>
# {{ $title }}

{{ $messageText }}

@if ($actionUrl)
<x-mail::button :url="$actionUrl">
View in Workspace
</x-mail::button>
@endif

Thanks,<br>
{{ config('app.name') }}
</x-mail::message>
