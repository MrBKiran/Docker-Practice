FROM alpine:3.25 AS build
COPY recipe.txt .
RUN echo "slow step" && sleep 8 && sha256sum recipe.txt > /result.txt

FROM alpine:3.25
COPY footer.txt /footer.txt
COPY --from=build /result.txt /result.txt
CMD ["cat", "/result.txt", "/footer.txt"]
